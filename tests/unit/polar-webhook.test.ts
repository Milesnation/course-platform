import { describe, expect, it, vi } from "vitest";
import {
  processPolarWebhookEvent,
  type PolarWebhookDeps,
  type PolarWebhookStore,
} from "@/lib/polar-webhook";

interface MockEntitlement {
  id: string;
  userId: string;
  type: "course" | "monthly" | "lifetime";
  courseId: string | null;
  status: "active" | "canceled_at_period_end" | "revoked" | "refunded";
  polarOrderId: string | null;
  polarSubscriptionId: string | null;
  polarProductId: string;
  polarCustomerId: string | null;
  amountCents: number | null;
  refundedCents: number;
  currentPeriodEnd: Date | null;
}

function createInMemoryWebhookHarness() {
  const events = new Map<
    string,
    { status: "processing" | "processed" | "failed"; errorMessage?: string }
  >();
  const entitlements: MockEntitlement[] = [];
  const coursesByProduct = new Map<string, string[]>([
    ["prod_course_1", ["course-uuid-1"]],
    ["prod_course_2", ["course-uuid-2"]],
    ["prod_shared", ["course-uuid-1", "course-uuid-2"]],
  ]);
  const customerToUser = new Map<string, string>();
  const emailToUser = new Map<string, string>([["student@example.com", "user-1"]]);
  const revokeSubscription = vi.fn(async (subId: string) => {
    void subId;
  });
  const onUserEntitlementsChanged = vi.fn((userId: string) => {
    void userId;
  });

  const store: PolarWebhookStore = {
    async claimEvent({ webhookId }) {
      const existing = events.get(webhookId);
      if (existing?.status === "processed") {
        return "already_processed";
      }
      events.set(webhookId, { status: "processing" });
      return "claimed";
    },
    async markEventProcessed(webhookId) {
      events.set(webhookId, { status: "processed" });
    },
    async markEventFailed(webhookId, errorMessage) {
      events.set(webhookId, { status: "failed", errorMessage });
    },
    async findUserIdByPolarCustomerId(customerId) {
      return customerToUser.get(customerId) ?? null;
    },
    async findUserIdByEmail(email) {
      return emailToUser.get(email) ?? null;
    },
    async linkPolarCustomerId(userId, polarCustomerId) {
      customerToUser.set(polarCustomerId, userId);
    },
    async findCourseIdsByPolarProductId(productId) {
      return coursesByProduct.get(productId) ?? [];
    },
    async upsertOrderEntitlement(params) {
      const existing = entitlements.find(
        (e) => e.polarOrderId === params.polarOrderId
      );
      if (existing) {
        existing.status = "active";
        existing.amountCents = params.amountCents;
        return;
      }
      entitlements.push({
        id: `ent_${entitlements.length + 1}`,
        userId: params.userId,
        type: params.type,
        courseId: params.courseId,
        status: "active",
        polarOrderId: params.polarOrderId,
        polarSubscriptionId: null,
        polarProductId: params.polarProductId,
        polarCustomerId: params.polarCustomerId,
        amountCents: params.amountCents,
        refundedCents: 0,
        currentPeriodEnd: null,
      });
    },
    async findActiveMonthlySubscriptions(userId) {
      const now = new Date();
      return entitlements
        .filter(
          (e) =>
            e.userId === userId &&
            e.type === "monthly" &&
            (e.status === "active" || e.status === "canceled_at_period_end") &&
            (!e.currentPeriodEnd || e.currentPeriodEnd > now)
        )
        .map((e) => ({ id: e.id, polarSubscriptionId: e.polarSubscriptionId }));
    },
    async markEntitlementRevokedById(entitlementId) {
      const target = entitlements.find((e) => e.id === entitlementId);
      if (target) target.status = "revoked";
    },
    async applyOrderRefund({ polarOrderId, refundedCents, isFullyRefunded }) {
      const target = entitlements.find((e) => e.polarOrderId === polarOrderId);
      if (!target) return { userId: null, revoked: false };
      target.refundedCents = Math.max(target.refundedCents, refundedCents);
      const shouldRevoke =
        isFullyRefunded ||
        (target.amountCents !== null &&
          target.amountCents > 0 &&
          target.refundedCents >= target.amountCents);
      if (shouldRevoke) {
        target.status = "refunded";
      }
      return { userId: target.userId, revoked: shouldRevoke };
    },
    async upsertSubscriptionEntitlement(params) {
      const existing = entitlements.find(
        (e) => e.polarSubscriptionId === params.polarSubscriptionId
      );
      if (existing) {
        existing.status = params.status;
        existing.currentPeriodEnd = params.currentPeriodEnd;
        return;
      }
      entitlements.push({
        id: `ent_${entitlements.length + 1}`,
        userId: params.userId,
        type: "monthly",
        courseId: null,
        status: params.status,
        polarOrderId: null,
        polarSubscriptionId: params.polarSubscriptionId,
        polarProductId: params.polarProductId,
        polarCustomerId: params.polarCustomerId,
        amountCents: null,
        refundedCents: 0,
        currentPeriodEnd: params.currentPeriodEnd,
      });
    },
  };

  const deps: PolarWebhookDeps = {
    store,
    revokeSubscription,
    monthlyProductId: "prod_monthly",
    lifetimeProductId: "prod_lifetime",
    onUserEntitlementsChanged,
  };

  return {
    deps,
    events,
    entitlements,
    revokeSubscription,
    onUserEntitlementsChanged,
  };
}

describe("Polar webhook processor", () => {
  it("grants single-course entitlement on order.paid and deduplicates retries", async () => {
    const h = createInMemoryWebhookHarness();
    const payload = {
      type: "order.paid",
      data: {
        id: "ord_101",
        product_id: "prod_course_1",
        total_amount: 2500,
        customer: { id: "cus_1", external_id: "user-1" },
      },
    };

    const first = await processPolarWebhookEvent(
      { webhookId: "wh_1", rawBody: JSON.stringify(payload), event: payload },
      h.deps
    );
    expect(first.status).toBe("processed");
    expect(h.entitlements).toHaveLength(1);
    expect(h.entitlements[0]).toMatchObject({
      userId: "user-1",
      type: "course",
      courseId: "course-uuid-1",
      status: "active",
      amountCents: 2500,
    });

    // Duplicate webhook delivery must be safely ignored
    const duplicate = await processPolarWebhookEvent(
      { webhookId: "wh_1", rawBody: JSON.stringify(payload), event: payload },
      h.deps
    );
    expect(duplicate.status).toBe("deduplicated");
    expect(h.entitlements).toHaveLength(1);
  });

  it("accepts metadata.courseId only when bound to the purchased shared Polar product", async () => {
    const h = createInMemoryWebhookHarness();
    const payload = {
      type: "order.paid",
      data: {
        id: "ord_shared_2",
        product_id: "prod_shared",
        total_amount: 2599,
        metadata: {
          userId: "user-1",
          plan: "course",
          courseId: "course-uuid-2",
        },
        customer: { id: "cus_1", external_id: "user-1" },
      },
    };

    const result = await processPolarWebhookEvent(
      { webhookId: "wh_shared_2", rawBody: JSON.stringify(payload), event: payload },
      h.deps
    );
    expect(result.status).toBe("processed");
    expect(h.entitlements[0]).toMatchObject({
      userId: "user-1",
      type: "course",
      courseId: "course-uuid-2",
      polarProductId: "prod_shared",
      status: "active",
      amountCents: 2599,
    });
  });

  it("ignores mismatched metadata.courseId on a single-course product and preserves product lookup", async () => {
    const h = createInMemoryWebhookHarness();
    const payload = {
      type: "order.paid",
      data: {
        id: "ord_mismatch_1",
        product_id: "prod_course_1",
        total_amount: 2500,
        metadata: {
          userId: "user-1",
          plan: "course",
          courseId: "course-uuid-2",
        },
        customer: { id: "cus_1", external_id: "user-1" },
      },
    };

    const result = await processPolarWebhookEvent(
      { webhookId: "wh_mismatch_1", rawBody: JSON.stringify(payload), event: payload },
      h.deps
    );
    expect(result.status).toBe("processed");
    expect(h.entitlements[0]).toMatchObject({
      userId: "user-1",
      type: "course",
      courseId: "course-uuid-1",
      polarProductId: "prod_course_1",
      status: "active",
    });
  });

  it("rejects ambiguous shared-product orders when metadata.courseId is missing or unbound and marks event failed", async () => {
    const h = createInMemoryWebhookHarness();
    const missingMetaPayload = {
      type: "order.paid",
      data: {
        id: "ord_ambiguous_missing",
        product_id: "prod_shared",
        total_amount: 2599,
        customer: { id: "cus_1", external_id: "user-1" },
      },
    };

    await expect(
      processPolarWebhookEvent(
        {
          webhookId: "wh_ambiguous_missing",
          rawBody: JSON.stringify(missingMetaPayload),
          event: missingMetaPayload,
        },
        h.deps
      )
    ).rejects.toThrow(/Ambiguous Polar product/);

    expect(h.events.get("wh_ambiguous_missing")?.status).toBe("failed");
    expect(h.entitlements).toHaveLength(0);

    const unboundMetaPayload = {
      type: "order.paid",
      data: {
        id: "ord_ambiguous_unbound",
        product_id: "prod_shared",
        total_amount: 2599,
        metadata: {
          userId: "user-1",
          plan: "course",
          courseId: "course-uuid-unrelated",
        },
        customer: { id: "cus_1", external_id: "user-1" },
      },
    };

    await expect(
      processPolarWebhookEvent(
        {
          webhookId: "wh_ambiguous_unbound",
          rawBody: JSON.stringify(unboundMetaPayload),
          event: unboundMetaPayload,
        },
        h.deps
      )
    ).rejects.toThrow(/Ambiguous Polar product/);

    expect(h.events.get("wh_ambiguous_unbound")?.status).toBe("failed");
    expect(h.entitlements).toHaveLength(0);
  });

  it("handles Monthly lifecycle: active -> canceled (keeps period end) -> uncanceled -> revoked", async () => {
    const h = createInMemoryWebhookHarness();
    const futureIso = new Date(Date.now() + 86_400_000 * 30).toISOString();

    await processPolarWebhookEvent(
      {
        webhookId: "wh_sub_1",
        rawBody: "{}",
        event: {
          type: "subscription.active",
          data: {
            id: "sub_abc",
            status: "active",
            product_id: "prod_monthly",
            current_period_end: futureIso,
            cancel_at_period_end: false,
            customer: { id: "cus_1", external_id: "user-1" },
          },
        },
      },
      h.deps
    );
    expect(h.entitlements[0].status).toBe("active");

    await processPolarWebhookEvent(
      {
        webhookId: "wh_sub_2",
        rawBody: "{}",
        event: {
          type: "subscription.canceled",
          data: {
            id: "sub_abc",
            status: "active",
            product_id: "prod_monthly",
            current_period_end: futureIso,
            cancel_at_period_end: true,
            customer: { id: "cus_1", external_id: "user-1" },
          },
        },
      },
      h.deps
    );
    expect(h.entitlements[0].status).toBe("canceled_at_period_end");
    expect(h.entitlements[0].currentPeriodEnd?.toISOString()).toBe(futureIso);

    await processPolarWebhookEvent(
      {
        webhookId: "wh_sub_3",
        rawBody: "{}",
        event: {
          type: "subscription.uncanceled",
          data: {
            id: "sub_abc",
            status: "active",
            product_id: "prod_monthly",
            current_period_end: futureIso,
            cancel_at_period_end: false,
            customer: { id: "cus_1", external_id: "user-1" },
          },
        },
      },
      h.deps
    );
    expect(h.entitlements[0].status).toBe("active");

    await processPolarWebhookEvent(
      {
        webhookId: "wh_sub_4",
        rawBody: "{}",
        event: {
          type: "subscription.revoked",
          data: {
            id: "sub_abc",
            status: "revoked",
            product_id: "prod_monthly",
            current_period_end: futureIso,
            customer: { id: "cus_1", external_id: "user-1" },
          },
        },
      },
      h.deps
    );
    expect(h.entitlements[0].status).toBe("revoked");
  });

  it("cancels active Monthly immediately when purchasing Lifetime and retries cleanly on transient API failure", async () => {
    const h = createInMemoryWebhookHarness();
    const futureIso = new Date(Date.now() + 86_400_000 * 30).toISOString();

    await processPolarWebhookEvent(
      {
        webhookId: "wh_m_1",
        rawBody: "{}",
        event: {
          type: "subscription.active",
          data: {
            id: "sub_monthly_live",
            status: "active",
            product_id: "prod_monthly",
            current_period_end: futureIso,
            customer: { id: "cus_1", external_id: "user-1" },
          },
        },
      },
      h.deps
    );

    // Simulate transient Polar API 502 on first Lifetime webhook delivery
    h.revokeSubscription.mockRejectedValueOnce(new Error("Polar 502 Bad Gateway"));

    const lifetimeEvent = {
      type: "order.paid",
      data: {
        id: "ord_life_1",
        product_id: "prod_lifetime",
        total_amount: 25000,
        customer: { id: "cus_1", external_id: "user-1" },
      },
    };

    await expect(
      processPolarWebhookEvent(
        {
          webhookId: "wh_life_1",
          rawBody: JSON.stringify(lifetimeEvent),
          event: lifetimeEvent,
        },
        h.deps
      )
    ).rejects.toThrow("Polar 502");

    expect(h.events.get("wh_life_1")?.status).toBe("failed");

    // Polar retries same webhookId: must succeed idempotently & revoke monthly sub
    const retry = await processPolarWebhookEvent(
      {
        webhookId: "wh_life_1",
        rawBody: JSON.stringify(lifetimeEvent),
        event: lifetimeEvent,
      },
      h.deps
    );

    expect(retry.status).toBe("processed");
    expect(h.revokeSubscription).toHaveBeenCalledWith("sub_monthly_live");
    expect(h.entitlements.find((e) => e.type === "lifetime")?.status).toBe("active");
    expect(h.entitlements.find((e) => e.type === "monthly")?.status).toBe("revoked");
  });

  it("preserves access on partial refund and revokes only that entitlement on full refund", async () => {
    const h = createInMemoryWebhookHarness();

    await processPolarWebhookEvent(
      {
        webhookId: "wh_c1",
        rawBody: "{}",
        event: {
          type: "order.paid",
          data: {
            id: "ord_c1",
            product_id: "prod_course_1",
            total_amount: 2500,
            customer: { id: "cus_1", external_id: "user-1" },
          },
        },
      },
      h.deps
    );

    await processPolarWebhookEvent(
      {
        webhookId: "wh_c2",
        rawBody: "{}",
        event: {
          type: "order.paid",
          data: {
            id: "ord_c2",
            product_id: "prod_course_2",
            total_amount: 2500,
            customer: { id: "cus_1", external_id: "user-1" },
          },
        },
      },
      h.deps
    );

    // Partial refund ($5 goodwill) on course 1 preserves access
    await processPolarWebhookEvent(
      {
        webhookId: "wh_ref_partial",
        rawBody: "{}",
        event: {
          type: "order.refunded",
          data: {
            id: "ord_c1",
            status: "partially_refunded",
            total_amount: 2500,
            refunded_amount: 500,
          },
        },
      },
      h.deps
    );
    expect(h.entitlements.find((e) => e.polarOrderId === "ord_c1")?.status).toBe("active");

    // Full refund on course 1 revokes ONLY course 1; course 2 remains active
    await processPolarWebhookEvent(
      {
        webhookId: "wh_ref_full",
        rawBody: "{}",
        event: {
          type: "order.refunded",
          data: {
            id: "ord_c1",
            status: "refunded",
            total_amount: 2500,
            refunded_amount: 2500,
          },
        },
      },
      h.deps
    );
    expect(h.entitlements.find((e) => e.polarOrderId === "ord_c1")?.status).toBe("refunded");
    expect(h.entitlements.find((e) => e.polarOrderId === "ord_c2")?.status).toBe("active");
  });
});
