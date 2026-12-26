export type EntitlementType = "course" | "monthly" | "lifetime";
export type EntitlementStatus =
  | "active"
  | "canceled_at_period_end"
  | "revoked"
  | "refunded";
export type UserRole = "student" | "admin";

export interface EntitlementRecord {
  type: EntitlementType;
  status: EntitlementStatus;
  courseId: string | null;
  currentPeriodEnd: Date | null;
}

export interface LessonAccessInput {
  userRole?: UserRole | null;
  lesson: {
    courseId: string;
    isFreePreview: boolean;
  };
  entitlements: readonly EntitlementRecord[];
  now?: Date;
}

export interface CoursePurchaseOptions {
  accessTier: "admin" | "lifetime" | "monthly" | "course" | "none";
  hasAccessToCourse: boolean;
  canBuySingleCourse: boolean;
  canSubscribeMonthly: boolean;
  canBuyLifetime: boolean;
  primaryStatusLabel: string | null;
}

/**
 * True when the user holds an active Lifetime all-access entitlement.
 */
export function hasActiveLifetime(
  entitlements: readonly EntitlementRecord[],
  _now: Date = new Date()
): boolean {
  void _now;
  return entitlements.some(
    (e) => e.type === "lifetime" && e.status === "active"
  );
}

/**
 * True when the user holds a Monthly subscription that is currently valid.
 * - `active` subscriptions remain valid until `currentPeriodEnd` (or if period end is not yet populated).
 * - `canceled_at_period_end` subscriptions retain access strictly while `now < currentPeriodEnd`.
 */
export function hasActiveMonthly(
  entitlements: readonly EntitlementRecord[],
  now: Date = new Date()
): boolean {
  return entitlements.some((e) => {
    if (e.type !== "monthly") return false;
    if (e.status === "active") {
      return e.currentPeriodEnd === null || e.currentPeriodEnd > now;
    }
    if (e.status === "canceled_at_period_end") {
      return e.currentPeriodEnd !== null && e.currentPeriodEnd > now;
    }
    return false;
  });
}

/**
 * True when the user has catalog-wide access (Lifetime or active Monthly).
 */
export function hasAllAccess(
  entitlements: readonly EntitlementRecord[],
  now: Date = new Date()
): boolean {
  return hasActiveLifetime(entitlements, now) || hasActiveMonthly(entitlements, now);
}

/**
 * True when the user owns a specific course directly (single-course entitlement)
 * or holds an active all-access plan.
 */
export function ownsCourse(
  entitlements: readonly EntitlementRecord[],
  courseId: string,
  now: Date = new Date()
): boolean {
  if (hasAllAccess(entitlements, now)) {
    return true;
  }
  return entitlements.some(
    (e) =>
      e.type === "course" &&
      e.status === "active" &&
      e.courseId === courseId
  );
}

/**
 * True when the user holds a direct single-course entitlement for this course
 * (used to keep unpublished draft courses accessible to direct buyers).
 */
export function hasDirectCourseEntitlement(
  entitlements: readonly EntitlementRecord[],
  courseId: string
): boolean {
  return entitlements.some(
    (e) =>
      e.type === "course" &&
      e.status === "active" &&
      e.courseId === courseId
  );
}

/**
 * Single source of truth for lesson video playback & resource download access.
 * A user can access a lesson if ANY of the following is true:
 * 1. `lesson.isFreePreview === true`
 * 2. `userRole === 'admin'`
 * 3. Active Lifetime entitlement
 * 4. Active or canceled-at-period-end Monthly subscription with `now < currentPeriodEnd`
 * 5. Active Single Course entitlement for `lesson.courseId`
 */
export function canAccessLesson({
  userRole,
  lesson,
  entitlements,
  now = new Date(),
}: LessonAccessInput): boolean {
  if (lesson.isFreePreview) return true;
  if (userRole === "admin") return true;
  return ownsCourse(entitlements, lesson.courseId, now);
}

/**
 * Computes exact CTA visibility and status copy for course sales & pricing views,
 * preventing duplicate purchases in both UI and server validation.
 */
export function getCoursePurchaseOptions({
  userRole,
  entitlements,
  courseId,
  now = new Date(),
}: {
  userRole?: UserRole | null;
  entitlements: readonly EntitlementRecord[];
  courseId: string;
  now?: Date;
}): CoursePurchaseOptions {
  if (userRole === "admin") {
    return {
      accessTier: "admin",
      hasAccessToCourse: true,
      canBuySingleCourse: false,
      canSubscribeMonthly: false,
      canBuyLifetime: false,
      primaryStatusLabel: "Instructor Access",
    };
  }

  if (hasActiveLifetime(entitlements, now)) {
    return {
      accessTier: "lifetime",
      hasAccessToCourse: true,
      canBuySingleCourse: false,
      canSubscribeMonthly: false,
      canBuyLifetime: false,
      primaryStatusLabel: "Included in Lifetime Access",
    };
  }

  if (hasActiveMonthly(entitlements, now)) {
    return {
      accessTier: "monthly",
      hasAccessToCourse: true,
      canBuySingleCourse: false,
      canSubscribeMonthly: false,
      canBuyLifetime: true,
      primaryStatusLabel: "Included in Monthly Access",
    };
  }

  if (hasDirectCourseEntitlement(entitlements, courseId)) {
    return {
      accessTier: "course",
      hasAccessToCourse: true,
      canBuySingleCourse: false,
      canSubscribeMonthly: true,
      canBuyLifetime: true,
      primaryStatusLabel: "Course Owned",
    };
  }

  return {
    accessTier: "none",
    hasAccessToCourse: false,
    canBuySingleCourse: true,
    canSubscribeMonthly: true,
    canBuyLifetime: true,
    primaryStatusLabel: null,
  };
}

/**
 * Evaluates whether a requested checkout purchase would be a duplicate.
 * Returns null if allowed, or an actionable conflict message if blocked.
 */
export function getDuplicatePurchaseReason({
  plan,
  courseId,
  entitlements,
  now = new Date(),
}: {
  plan: EntitlementType;
  courseId?: string | null;
  entitlements: readonly EntitlementRecord[];
  now?: Date;
}): string | null {
  if (hasActiveLifetime(entitlements, now)) {
    return "You already have Lifetime All-Access to every course.";
  }

  if (plan === "monthly" && hasActiveMonthly(entitlements, now)) {
    return "You already have an active Monthly All-Access subscription.";
  }

  if (plan === "course") {
    if (!courseId) {
      return "A valid course is required for single-course checkout.";
    }
    if (ownsCourse(entitlements, courseId, now)) {
      return hasActiveMonthly(entitlements, now)
        ? "This course is already included in your Monthly All-Access subscription."
        : "You already own this course.";
    }
  }

  return null;
}
