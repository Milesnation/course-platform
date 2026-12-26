import { describe, expect, it } from "vitest";
import {
  canAccessLesson,
  getCoursePurchaseOptions,
  getDuplicatePurchaseReason,
  hasActiveLifetime,
  hasActiveMonthly,
  hasAllAccess,
  ownsCourse,
  type EntitlementRecord,
} from "@/lib/entitlements";

const NOW = new Date("2026-12-26T12:00:00Z");
const FUTURE = new Date("2027-01-26T12:00:00Z");
const PAST = new Date("2026-11-26T12:00:00Z");

describe("entitlements domain matrix", () => {
  it("allows logged-out visitors to access free preview lessons only", () => {
    expect(
      canAccessLesson({
        userRole: null,
        lesson: { courseId: "course-1", isFreePreview: true },
        entitlements: [],
        now: NOW,
      })
    ).toBe(true);

    expect(
      canAccessLesson({
        userRole: null,
        lesson: { courseId: "course-1", isFreePreview: false },
        entitlements: [],
        now: NOW,
      })
    ).toBe(false);
  });

  it("always grants access to admins regardless of entitlements", () => {
    expect(
      canAccessLesson({
        userRole: "admin",
        lesson: { courseId: "course-99", isFreePreview: false },
        entitlements: [],
        now: NOW,
      })
    ).toBe(true);

    const opts = getCoursePurchaseOptions({
      userRole: "admin",
      entitlements: [],
      courseId: "course-99",
      now: NOW,
    });
    expect(opts.accessTier).toBe("admin");
    expect(opts.hasAccessToCourse).toBe(true);
    expect(opts.canBuySingleCourse).toBe(false);
    expect(opts.canSubscribeMonthly).toBe(false);
    expect(opts.canBuyLifetime).toBe(false);
  });

  it("grants access for active Lifetime and blocks all duplicate purchases", () => {
    const ents: EntitlementRecord[] = [
      { type: "lifetime", status: "active", courseId: null, currentPeriodEnd: null },
    ];
    expect(hasActiveLifetime(ents, NOW)).toBe(true);
    expect(hasAllAccess(ents, NOW)).toBe(true);
    expect(ownsCourse(ents, "any-course", NOW)).toBe(true);

    const opts = getCoursePurchaseOptions({
      userRole: "student",
      entitlements: ents,
      courseId: "course-1",
      now: NOW,
    });
    expect(opts.accessTier).toBe("lifetime");
    expect(opts.canBuySingleCourse).toBe(false);
    expect(opts.canSubscribeMonthly).toBe(false);
    expect(opts.canBuyLifetime).toBe(false);

    expect(
      getDuplicatePurchaseReason({ plan: "course", courseId: "course-1", entitlements: ents, now: NOW })
    ).not.toBeNull();
    expect(
      getDuplicatePurchaseReason({ plan: "monthly", entitlements: ents, now: NOW })
    ).not.toBeNull();
    expect(
      getDuplicatePurchaseReason({ plan: "lifetime", entitlements: ents, now: NOW })
    ).not.toBeNull();
  });

  it("handles Monthly active, canceled_at_period_end (valid vs expired), and revoked", () => {
    const activeMonthly: EntitlementRecord[] = [
      { type: "monthly", status: "active", courseId: null, currentPeriodEnd: FUTURE },
    ];
    expect(hasActiveMonthly(activeMonthly, NOW)).toBe(true);
    expect(ownsCourse(activeMonthly, "course-1", NOW)).toBe(true);

    // Monthly holder can upgrade to Lifetime, but cannot buy single course or another Monthly
    const monthlyOpts = getCoursePurchaseOptions({
      userRole: "student",
      entitlements: activeMonthly,
      courseId: "course-1",
      now: NOW,
    });
    expect(monthlyOpts.canBuySingleCourse).toBe(false);
    expect(monthlyOpts.canSubscribeMonthly).toBe(false);
    expect(monthlyOpts.canBuyLifetime).toBe(true);
    expect(
      getDuplicatePurchaseReason({ plan: "lifetime", entitlements: activeMonthly, now: NOW })
    ).toBeNull();
    expect(
      getDuplicatePurchaseReason({ plan: "monthly", entitlements: activeMonthly, now: NOW })
    ).not.toBeNull();
    expect(
      getDuplicatePurchaseReason({ plan: "course", courseId: "course-1", entitlements: activeMonthly, now: NOW })
    ).not.toBeNull();

    // Canceled at period end keeps access while now < currentPeriodEnd
    const cancelingValid: EntitlementRecord[] = [
      {
        type: "monthly",
        status: "canceled_at_period_end",
        courseId: null,
        currentPeriodEnd: FUTURE,
      },
    ];
    expect(hasActiveMonthly(cancelingValid, NOW)).toBe(true);

    // Canceled at period end loses access once period has passed
    const cancelingExpired: EntitlementRecord[] = [
      {
        type: "monthly",
        status: "canceled_at_period_end",
        courseId: null,
        currentPeriodEnd: PAST,
      },
    ];
    expect(hasActiveMonthly(cancelingExpired, NOW)).toBe(false);

    // Revoked loses access immediately even with future period end
    const revokedMonthly: EntitlementRecord[] = [
      {
        type: "monthly",
        status: "revoked",
        courseId: null,
        currentPeriodEnd: FUTURE,
      },
    ];
    expect(hasActiveMonthly(revokedMonthly, NOW)).toBe(false);
  });

  it("grants single-course access strictly to the purchased course and rejects refunded ones", () => {
    const ents: EntitlementRecord[] = [
      { type: "course", status: "active", courseId: "course-1", currentPeriodEnd: null },
      { type: "course", status: "refunded", courseId: "course-2", currentPeriodEnd: null },
    ];

    expect(ownsCourse(ents, "course-1", NOW)).toBe(true);
    expect(ownsCourse(ents, "course-2", NOW)).toBe(false);
    expect(ownsCourse(ents, "course-3", NOW)).toBe(false);

    const ownedOpts = getCoursePurchaseOptions({
      userRole: "student",
      entitlements: ents,
      courseId: "course-1",
      now: NOW,
    });
    expect(ownedOpts.accessTier).toBe("course");
    expect(ownedOpts.canBuySingleCourse).toBe(false);
    expect(ownedOpts.canSubscribeMonthly).toBe(true);
    expect(ownedOpts.canBuyLifetime).toBe(true);

    // Can still buy course-2 (was refunded) or course-3
    expect(
      getDuplicatePurchaseReason({ plan: "course", courseId: "course-1", entitlements: ents, now: NOW })
    ).not.toBeNull();
    expect(
      getDuplicatePurchaseReason({ plan: "course", courseId: "course-2", entitlements: ents, now: NOW })
    ).toBeNull();
  });
});
