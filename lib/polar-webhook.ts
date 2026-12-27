import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  courses,
  entitlements,
  userProfiles,
  webhookEvents,
} from "@/db/schema";
import {
  getPolarClient,
  getPolarLifetimeProductId,
  getPolarMonthlyProductId,
} from "@/lib/polar";

export interface PolarOrderWebhookData {
  id: string;
  status?: string;
  paid?: boolean;
  total_amount?: number;
  net_amount?: number;
  subtotal_amount?: number;
  refunded_amount?: number;
  product_id?: string | null;
  subscription_id?: string | null;
  customer_id?: string | null;
  customer?: {
    id?: string | null;
    external_id?: string | null;
    email?: string | null;
  } | null;
  metadata?: Record<string, unknown> | null;
}

export interface PolarSubscriptionWebhookData {
  id: string;
  status: string;
  product_id?: string | null;
  customer_id?: string | null;
  current_period_end?: string | null;
  cancel_at_period_end?: boolean | null;
  customer?: {
    id?: string | null;
    external_id?: string | null;
    email?: string | null;
  } | null;
  metadata?: Record<string, unknown> | null;
}

export interface PolarWebhookEventLike {
  type: string;
  event_id?: string;
  data: unknown;
}

export interface PolarWebhookStore {
  claimEvent(params: {
    webhookId: string;
    type: string;
    payloadHash: string;
  }): Promise<"claimed" | "already_processed">;
  markEventProcessed(webhookId: string): Promise<void>;
  markEventFailed(webhookId: string, errorMessage: string): Promise<void>;
  findUserIdByPolarCustomerId(polarCustomerId: string): Promise<string | null>;
  findUserIdByEmail(email: string): Promise<string | null>;
  linkPolarCustomerId(userId: string, polarCustomerId: string): Promise<void>;
  findCourseIdsByPolarProductId(polarProductId: string): Promise<string[]>;
  upsertOrderEntitlement(params: {
    userId: string;
    type: "course" | "lifetime";
    courseId: string | null;
    polarOrderId: string;
    polarProductId: string;
    polarCustomerId: string | null;
    amountCents: number | null;
  }): Promise<void>;
  findActiveMonthlySubscriptions(
    userId: string
  ): Promise<Array<{ id: string; polarSubscriptionId: string | null }>>;
  markEntitlementRevokedById(entitlementId: string): Promise<void>;
  applyOrderRefund(params: {
    polarOrderId: string;
    refundedCents: number;
    isFullyRefunded: boolean;
  }): Promise<{ userId: string | null; revoked: boolean }>;
  upsertSubscriptionEntitlement(params: {
    userId: string;
    polarSubscriptionId: string;
    polarProductId: string;
    polarCustomerId: string | null;
    status: "active" | "canceled_at_period_end" | "revoked";
    currentPeriodEnd: Date | null;
  }): Promise<void>;
}

export interface PolarWebhookDeps {
  store: PolarWebhookStore;
  revokeSubscription: (polarSubscriptionId: string) => Promise<void>;
  monthlyProductId: string;
  lifetimeProductId: string;
  onUserEntitlementsChanged?: (userId: string) => void;
}

export function hashWebhookPayload(rawBody: string): string {
  return createHash("sha256").update(rawBody).digest("hex");
}

function readMetadataString(
  metadata: Record<string, unknown> | null | undefined,
  key: string
): string | null {
  if (!metadata) return null;
  const val = metadata[key];
  return typeof val === "string" && val.trim().length > 0 ? val.trim() : null;
}

function parseOptionalDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

async function resolveUserId(
  data: {
    customer_id?: string | null;
    customer?: {
      id?: string | null;
      external_id?: string | null;
      email?: string | null;
    } | null;
    metadata?: Record<string, unknown> | null;
  },
  store: PolarWebhookStore
): Promise<{ userId: string | null; polarCustomerId: string | null }> {
  const polarCustomerId =
    data.customer?.id?.trim() || data.customer_id?.trim() || null;

  let userId =
    data.customer?.external_id?.trim() ||
    readMetadataString(data.metadata, "userId") ||
    null;

  if (!userId && polarCustomerId) {
    userId = await store.findUserIdByPolarCustomerId(polarCustomerId);
  }

  if (!userId && data.customer?.email) {
    userId = await store.findUserIdByEmail(data.customer.email.trim().toLowerCase());
  }

  if (userId && polarCustomerId) {
    await store.linkPolarCustomerId(userId, polarCustomerId);
  }

  return { userId, polarCustomerId };
}

/**
 * Core idempotent Polar webhook processor.
 * - Deduplicates via `webhook_events` keyed by Standard Webhooks `webhook-id`.
 * - Handles `order.paid`, `order.refunded` (full vs partial), and all `subscription.*` events.
 * - Immediately cancels any active Monthly subscription when Lifetime is purchased.
 * - Re-throws transient Polar API errors after marking the event `failed` so Polar retries.
 */
export async function processPolarWebhookEvent(
  params: {
    webhookId: string;
    rawBody: string;
    event: PolarWebhookEventLike;
  },
  deps: PolarWebhookDeps
): Promise<{
  status: "processed" | "deduplicated" | "ignored";
  affectedUserId: string | null;
}> {
  const { webhookId, rawBody, event } = params;
  const { store, revokeSubscription, monthlyProductId, lifetimeProductId } = deps;

  const claim = await store.claimEvent({
    webhookId,
    type: event.type,
    payloadHash: hashWebhookPayload(rawBody),
  });

  if (claim === "already_processed") {
    return { status: "deduplicated", affectedUserId: null };
  }

  let affectedUserId: string | null = null;

  try {
    switch (event.type) {
      case "order.paid": {
        const order = event.data as PolarOrderWebhookData;

        // Subscription invoices/renewals are governed by subscription.* events.
        if (order.subscription_id) {
          break;
        }

        const productId = order.product_id?.trim() ?? "";
        if (!productId) {
          break;
        }

        const { userId, polarCustomerId } = await resolveUserId(order, store);
        if (!userId) {
          throw new Error(
            `Could not resolve userId for Polar order ${order.id}`
          );
        }
        affectedUserId = userId;

        const isLifetime =
          Boolean(lifetimeProductId && productId === lifetimeProductId) ||
          readMetadataString(order.metadata, "plan") === "lifetime";

        const amountCents =
          typeof order.total_amount === "number"
            ? order.total_amount
            : typeof order.net_amount === "number"
              ? order.net_amount
              : typeof order.subtotal_amount === "number"
                ? order.subtotal_amount
                : null;

        if (isLifetime) {
          await store.upsertOrderEntitlement({
            userId,
            type: "lifetime",
            courseId: null,
            polarOrderId: order.id,
            polarProductId: productId,
            polarCustomerId,
            amountCents,
          });

          // Monthly -> Lifetime rule: immediately revoke any active monthly subscriptions.
          const activeMonthlySubs =
            await store.findActiveMonthlySubscriptions(userId);
          for (const sub of activeMonthlySubs) {
            if (sub.polarSubscriptionId) {
              await revokeSubscription(sub.polarSubscriptionId);
            }
            await store.markEntitlementRevokedById(sub.id);
          }
        } else {
          // Validate metadata.courseId against the courses bound to the
          // purchased Polar product so customer-supplied or mismatched IDs
          // cannot override product ownership, and reject ambiguous shared
          // products that lack a valid bound metadata.courseId.
          const metadataCourseId = readMetadataString(
            order.metadata,
            "courseId"
          );
          const matchingCourseIds = productId
            ? await store.findCourseIdsByPolarProductId(productId)
            : [];

          let courseId: string | null = null;
          if (metadataCourseId && matchingCourseIds.includes(metadataCourseId)) {
            courseId = metadataCourseId;
          } else if (matchingCourseIds.length === 1) {
            courseId = matchingCourseIds[0];
          } else if (matchingCourseIds.length > 1) {
            throw new Error(
              `Ambiguous Polar product "${productId}" matches ${matchingCourseIds.length} courses and order ${order.id} does not include a valid bound courseId.`
            );
          }

          if (!courseId) {
            // Unmapped non-course product (e.g. future add-on); acknowledge safely.
            break;
          }

          await store.upsertOrderEntitlement({
            userId,
            type: "course",
            courseId,
            polarOrderId: order.id,
            polarProductId: productId,
            polarCustomerId,
            amountCents,
          });
        }
        break;
      }

      case "order.refunded": {
        const order = event.data as PolarOrderWebhookData;
        const refundedCents = Math.max(0, Math.round(order.refunded_amount ?? 0));
        const totalCents =
          typeof order.total_amount === "number"
            ? order.total_amount
            : typeof order.net_amount === "number"
              ? order.net_amount
              : null;

        const isFullyRefunded =
          order.status === "refunded" ||
          (totalCents !== null && totalCents > 0 && refundedCents >= totalCents);

        const result = await store.applyOrderRefund({
          polarOrderId: order.id,
          refundedCents,
          isFullyRefunded,
        });
        affectedUserId = result.userId;
        break;
      }

      case "subscription.created":
      case "subscription.active":
      case "subscription.updated":
      case "subscription.canceled":
      case "subscription.uncanceled":
      case "subscription.revoked": {
        const sub = event.data as PolarSubscriptionWebhookData;
        const productId = sub.product_id?.trim() ?? "";

        if (
          monthlyProductId &&
          productId &&
          productId !== monthlyProductId &&
          readMetadataString(sub.metadata, "plan") !== "monthly"
        ) {
          break;
        }

        const { userId, polarCustomerId } = await resolveUserId(sub, store);
        if (!userId) {
          throw new Error(
            `Could not resolve userId for Polar subscription ${sub.id}`
          );
        }
        affectedUserId = userId;

        let mappedStatus: "active" | "canceled_at_period_end" | "revoked";
        if (event.type === "subscription.revoked" || sub.status === "revoked") {
          mappedStatus = "revoked";
        } else if (event.type === "subscription.uncanceled") {
          mappedStatus = "active";
        } else if (
          event.type === "subscription.canceled" ||
          sub.cancel_at_period_end === true ||
          sub.status === "canceled"
        ) {
          mappedStatus = "canceled_at_period_end";
        } else if (sub.status === "active" || sub.status === "trialing") {
          mappedStatus = "active";
        } else {
          // incomplete / past_due / unpaid — do not grant new access; revoke if ended
          mappedStatus = "revoked";
        }

        await store.upsertSubscriptionEntitlement({
          userId,
          polarSubscriptionId: sub.id,
          polarProductId: productId || monthlyProductId || "monthly",
          polarCustomerId,
          status: mappedStatus,
          currentPeriodEnd: parseOptionalDate(sub.current_period_end),
        });
        break;
      }

      default:
        await store.markEventProcessed(webhookId);
        return { status: "ignored", affectedUserId: null };
    }

    await store.markEventProcessed(webhookId);
    if (affectedUserId && deps.onUserEntitlementsChanged) {
      deps.onUserEntitlementsChanged(affectedUserId);
    }
    return { status: "processed", affectedUserId };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown webhook processing error";
    await store.markEventFailed(webhookId, message);
    throw error;
  }
}

/**
 * Production Postgres-backed store implementation using Drizzle ORM on Neon.
 */
export function createDrizzlePolarWebhookStore(): PolarWebhookStore {
  return {
    async claimEvent({ webhookId, type, payloadHash }) {
      const existing = await db.query.webhookEvents.findFirst({
        where: eq(webhookEvents.id, webhookId),
      });

      if (existing) {
        if (existing.status === "processed") {
          return "already_processed";
        }
        await db
          .update(webhookEvents)
          .set({
            status: "processing",
            errorMessage: null,
            payloadHash,
          })
          .where(eq(webhookEvents.id, webhookId));
        return "claimed";
      }

      const inserted = await db
        .insert(webhookEvents)
        .values({
          id: webhookId,
          type,
          status: "processing",
          payloadHash,
        })
        .onConflictDoNothing({ target: webhookEvents.id })
        .returning({ id: webhookEvents.id });

      if (inserted.length === 0) {
        const refetched = await db.query.webhookEvents.findFirst({
          where: eq(webhookEvents.id, webhookId),
        });
        if (refetched?.status === "processed") {
          return "already_processed";
        }
      }

      return "claimed";
    },

    async markEventProcessed(webhookId) {
      await db
        .update(webhookEvents)
        .set({
          status: "processed",
          processedAt: new Date(),
          errorMessage: null,
        })
        .where(eq(webhookEvents.id, webhookId));
    },

    async markEventFailed(webhookId, errorMessage) {
      await db
        .update(webhookEvents)
        .set({
          status: "failed",
          errorMessage: errorMessage.slice(0, 500),
        })
        .where(eq(webhookEvents.id, webhookId));
    },

    async findUserIdByPolarCustomerId(polarCustomerId) {
      const row = await db.query.userProfiles.findFirst({
        where: eq(userProfiles.polarCustomerId, polarCustomerId),
        columns: { id: true },
      });
      return row?.id ?? null;
    },

    async findUserIdByEmail(email) {
      const row = await db.query.userProfiles.findFirst({
        where: eq(userProfiles.email, email),
        columns: { id: true },
      });
      return row?.id ?? null;
    },

    async linkPolarCustomerId(userId, polarCustomerId) {
      await db
        .update(userProfiles)
        .set({ polarCustomerId, updatedAt: new Date() })
        .where(eq(userProfiles.id, userId))
        .catch(() => {
          // Ignore unique constraint race if already linked to this customer
        });
    },

    async findCourseIdsByPolarProductId(polarProductId) {
      const rows = await db.query.courses.findMany({
        where: eq(courses.polarProductId, polarProductId),
        columns: { id: true },
      });
      return rows.map((row) => row.id);
    },

    async upsertOrderEntitlement({
      userId,
      type,
      courseId,
      polarOrderId,
      polarProductId,
      polarCustomerId,
      amountCents,
    }) {
      const now = new Date();
      await db
        .insert(entitlements)
        .values({
          userId,
          type,
          courseId,
          status: "active",
          polarOrderId,
          polarProductId,
          polarCustomerId,
          amountCents,
          grantedAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: entitlements.polarOrderId,
          set: {
            userId,
            type,
            courseId,
            status: "active",
            polarProductId,
            polarCustomerId,
            amountCents,
            revokedAt: null,
            updatedAt: now,
          },
        });
    },

    async findActiveMonthlySubscriptions(userId) {
      const rows = await db.query.entitlements.findMany({
        where: and(
          eq(entitlements.userId, userId),
          eq(entitlements.type, "monthly")
        ),
        columns: {
          id: true,
          status: true,
          polarSubscriptionId: true,
          currentPeriodEnd: true,
        },
      });
      const now = new Date();
      return rows
        .filter(
          (r) =>
            (r.status === "active" || r.status === "canceled_at_period_end") &&
            (!r.currentPeriodEnd || r.currentPeriodEnd > now)
        )
        .map((r) => ({ id: r.id, polarSubscriptionId: r.polarSubscriptionId }));
    },

    async markEntitlementRevokedById(entitlementId) {
      const now = new Date();
      await db
        .update(entitlements)
        .set({
          status: "revoked",
          revokedAt: now,
          updatedAt: now,
        })
        .where(eq(entitlements.id, entitlementId));
    },

    async applyOrderRefund({ polarOrderId, refundedCents, isFullyRefunded }) {
      const existing = await db.query.entitlements.findFirst({
        where: eq(entitlements.polarOrderId, polarOrderId),
      });
      if (!existing) {
        return { userId: null, revoked: false };
      }

      const nextRefundedCents = Math.max(existing.refundedCents, refundedCents);
      const shouldRevoke =
        isFullyRefunded ||
        (existing.amountCents !== null &&
          existing.amountCents > 0 &&
          nextRefundedCents >= existing.amountCents);

      const now = new Date();
      await db
        .update(entitlements)
        .set({
          refundedCents: nextRefundedCents,
          ...(shouldRevoke
            ? { status: "refunded" as const, revokedAt: now }
            : {}),
          updatedAt: now,
        })
        .where(eq(entitlements.id, existing.id));

      return { userId: existing.userId, revoked: shouldRevoke };
    },

    async upsertSubscriptionEntitlement({
      userId,
      polarSubscriptionId,
      polarProductId,
      polarCustomerId,
      status,
      currentPeriodEnd,
    }) {
      const now = new Date();
      const revokedAt = status === "revoked" ? now : null;
      await db
        .insert(entitlements)
        .values({
          userId,
          type: "monthly",
          courseId: null,
          status,
          polarSubscriptionId,
          polarProductId,
          polarCustomerId,
          currentPeriodEnd,
          grantedAt: now,
          revokedAt,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: entitlements.polarSubscriptionId,
          set: {
            userId,
            status,
            polarProductId,
            polarCustomerId,
            currentPeriodEnd,
            revokedAt,
            updatedAt: now,
          },
        });
    },
  };
}

export function createProductionPolarWebhookDeps(
  onUserEntitlementsChanged?: (userId: string) => void
): PolarWebhookDeps {
  return {
    store: createDrizzlePolarWebhookStore(),
    revokeSubscription: async (polarSubscriptionId) => {
      const polar = getPolarClient();
      await polar.subscriptions.revoke(polarSubscriptionId);
    },
    monthlyProductId: getPolarMonthlyProductId(),
    lifetimeProductId: getPolarLifetimeProductId(),
    onUserEntitlementsChanged,
  };
}
