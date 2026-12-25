import { asc, eq } from "drizzle-orm";
import { db } from "./index";
import {
  courses,
  entitlements,
  lessonProgress,
  lessonResources,
  lessons,
  sections,
  userProfiles,
  type EntitlementRow,
  type LessonResourceRow,
  type LessonRow,
} from "./schema";

export interface CourseQueryAccessOptions {
  userId?: string | null;
}

export interface UserAccessSummary {
  isAdmin: boolean;
  hasAllAccess: boolean;
  ownedCourseIds: Set<string>;
}

export function evaluateEntitlementsAccess(
  userEntitlements: Pick<
    EntitlementRow,
    "type" | "status" | "courseId" | "currentPeriodEnd"
  >[],
  now: Date = new Date()
): { hasAllAccess: boolean; ownedCourseIds: Set<string> } {
  const hasLifetime = userEntitlements.some(
    (e) => e.type === "lifetime" && e.status === "active"
  );
  const hasMonthly = userEntitlements.some(
    (e) =>
      e.type === "monthly" &&
      (e.status === "active" || e.status === "canceled_at_period_end") &&
      (!e.currentPeriodEnd || e.currentPeriodEnd > now)
  );
  const ownedCourseIds = new Set<string>(
    userEntitlements
      .filter((e) => e.type === "course" && e.status === "active" && e.courseId)
      .map((e) => e.courseId!)
  );

  return {
    hasAllAccess: hasLifetime || hasMonthly,
    ownedCourseIds,
  };
}

export async function getUserAccessSummaryFromDb(
  userId?: string | null
): Promise<UserAccessSummary> {
  if (!userId) {
    return { isAdmin: false, hasAllAccess: false, ownedCourseIds: new Set() };
  }

  const [profile, userEntitlements] = await Promise.all([
    db.query.userProfiles.findFirst({
      where: eq(userProfiles.id, userId),
      columns: { role: true },
    }),
    db.query.entitlements.findMany({
      where: eq(entitlements.userId, userId),
      columns: {
        type: true,
        status: true,
        courseId: true,
        currentPeriodEnd: true,
      },
    }),
  ]);

  if (profile?.role === "admin") {
    return { isAdmin: true, hasAllAccess: true, ownedCourseIds: new Set() };
  }

  const { hasAllAccess, ownedCourseIds } =
    evaluateEntitlementsAccess(userEntitlements);
  return { isAdmin: false, hasAllAccess, ownedCourseIds };
}

export function hasCourseAccessFromSummary(
  access: UserAccessSummary,
  courseId: string
): boolean {
  return (
    access.isAdmin || access.hasAllAccess || access.ownedCourseIds.has(courseId)
  );
}

export async function hasUserCourseAccessBySlugFromDb(
  userId: string | null | undefined,
  courseSlug: string
): Promise<boolean> {
  if (!userId) return false;

  const [access, course] = await Promise.all([
    getUserAccessSummaryFromDb(userId),
    db.query.courses.findFirst({
      where: eq(courses.slug, courseSlug),
      columns: { id: true },
    }),
  ]);

  if (access.isAdmin || access.hasAllAccess) return true;
  if (!course) return false;
  return access.ownedCourseIds.has(course.id);
}

type SanitizedLesson<T extends LessonRow> = Omit<
  T,
  "markdownContent" | "videoPath"
> & {
  markdownContent?: string | null;
  videoPath?: string | null;
};

function sanitizeLessonForViewer<T extends LessonRow>(
  lesson: T,
  canAccessPaidContent: boolean
): SanitizedLesson<T> {
  if (canAccessPaidContent || lesson.isFreePreview) {
    return lesson;
  }

  const sanitized: SanitizedLesson<T> = { ...lesson };
  delete sanitized.markdownContent;
  delete sanitized.videoPath;
  return sanitized;
}

function sanitizeLessonWithResourcesForViewer<
  T extends LessonRow & { resources: LessonResourceRow[] },
>(
  lesson: T,
  canAccessPaidContent: boolean
): Omit<T, "markdownContent" | "videoPath" | "resources"> & {
  markdownContent?: string | null;
  videoPath?: string | null;
  resources: LessonResourceRow[];
} {
  if (canAccessPaidContent || lesson.isFreePreview) {
    return lesson;
  }

  const sanitized: Omit<T, "markdownContent" | "videoPath" | "resources"> & {
    markdownContent?: string | null;
    videoPath?: string | null;
    resources: LessonResourceRow[];
  } = {
    ...lesson,
    resources: [],
  };
  delete sanitized.markdownContent;
  delete sanitized.videoPath;
  return sanitized;
}

export async function getPublishedCoursesFromDb(
  options?: CourseQueryAccessOptions
) {
  const [courseRows, access] = await Promise.all([
    db.query.courses.findMany({
      where: eq(courses.status, "published"),
      orderBy: [asc(courses.sortOrder), asc(courses.createdAt)],
      with: {
        sections: {
          orderBy: [asc(sections.position)],
          with: {
            lessons: {
              orderBy: [asc(lessons.position)],
            },
          },
        },
      },
    }),
    getUserAccessSummaryFromDb(options?.userId),
  ]);

  return courseRows.map((course) => {
    const canAccessPaid = hasCourseAccessFromSummary(access, course.id);
    return {
      ...course,
      sections: course.sections.map((section) => ({
        ...section,
        lessons: section.lessons.map((lesson) =>
          sanitizeLessonForViewer(lesson, canAccessPaid)
        ),
      })),
    };
  });
}

export async function getCourseBySlugFromDb(
  slug: string,
  options?: CourseQueryAccessOptions
) {
  const [course, access] = await Promise.all([
    db.query.courses.findFirst({
      where: eq(courses.slug, slug),
      with: {
        sections: {
          orderBy: [asc(sections.position)],
          with: {
            lessons: {
              orderBy: [asc(lessons.position)],
              with: {
                resources: {
                  orderBy: [asc(lessonResources.position)],
                },
              },
            },
          },
        },
      },
    }),
    getUserAccessSummaryFromDb(options?.userId),
  ]);

  if (!course) return undefined;

  const canAccessPaid = hasCourseAccessFromSummary(access, course.id);

  return {
    ...course,
    sections: course.sections.map((section) => ({
      ...section,
      lessons: section.lessons.map((lesson) =>
        sanitizeLessonWithResourcesForViewer(lesson, canAccessPaid)
      ),
    })),
  };
}

export async function getUserEntitlementsFromDb(userId: string) {
  return db.query.entitlements.findMany({
    where: eq(entitlements.userId, userId),
  });
}

export async function getUserProgressFromDb(userId: string) {
  return db.query.lessonProgress.findMany({
    where: eq(lessonProgress.userId, userId),
  });
}

export async function getAdminUsersDirectoryFromDb() {
  return db.query.userProfiles.findMany({
    orderBy: [asc(userProfiles.createdAt)],
    with: {
      entitlements: {
        with: {
          course: true,
        },
      },
    },
  });
}
