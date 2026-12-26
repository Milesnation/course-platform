import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  courses,
  entitlements,
  lessonResources,
  lessons,
  sections,
  userProfiles,
} from "@/db/schema";
import {
  isImageKitConfigured,
  resolvePublicMediaUrl,
} from "@/lib/imagekit";
import { getCourseById as getMockCourseById } from "@/lib/mock-data";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export type AdminCourseLevel =
  | "Beginner"
  | "Intermediate"
  | "Advanced"
  | "All Levels";

export type AdminCourseStatus = "draft" | "published" | "archived";
export type AdminVideoStatus = "none" | "processing" | "ready" | "failed";

export interface AdminResourceDetail {
  id: string;
  lessonId: string;
  type: "file" | "link";
  title: string;
  filePath: string | null;
  fileSizeBytes: number | null;
  mimeType: string | null;
  externalUrl: string | null;
  position: number;
}

export interface AdminLessonDetail {
  id: string;
  courseId: string;
  sectionId: string;
  slug: string;
  title: string;
  summary: string;
  markdownContent: string;
  videoPath: string | null;
  videoDurationSeconds: number;
  videoStatus: AdminVideoStatus;
  isFreePreview: boolean;
  position: number;
  resources: AdminResourceDetail[];
}

export interface AdminSectionDetail {
  id: string;
  courseId: string;
  title: string;
  position: number;
  lessons: AdminLessonDetail[];
}

export interface AdminCourseDetail {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  level: AdminCourseLevel;
  thumbnailPath: string | null;
  thumbnailUrl: string;
  previewVideoPath: string | null;
  previewVideoUrl: string | null;
  previewVideoStatus: AdminVideoStatus;
  priceCents: number;
  polarProductId: string;
  status: AdminCourseStatus;
  sortOrder: number;
  ordersCount: number;
  updatedAt: string;
  sections: AdminSectionDetail[];
}

export interface AdminCourseSummary {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  level: AdminCourseLevel;
  thumbnailUrl: string;
  priceCents: number;
  status: AdminCourseStatus;
  lessonCount: number;
  sectionCount: number;
  ordersCount: number;
  updatedAt: string;
}

export interface AdminOverviewData {
  stats: {
    totalCourses: number;
    publishedCourses: number;
    draftCourses: number;
    archivedCourses: number;
    totalSections: number;
    totalLessons: number;
    totalUsers: number;
    activeEntitlements: number;
  };
  integrations: {
    imageKitConfigured: boolean;
    polarConfigured: boolean;
  };
  recentCourses: AdminCourseSummary[];
}

export interface AdminUserDirectoryItem {
  id: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  role: "student" | "admin";
  polarCustomerId: string | null;
  joinedAt: string;
  tier: "admin" | "lifetime" | "monthly" | "single" | "free";
  subscriptionStatus?: "active" | "canceled_at_period_end";
  currentPeriodEnd?: string | null;
  ownedCourses: { slug: string; title: string }[];
  completedLessonsCount: number;
}

export function normalizeLevel(
  level: string | null | undefined
): AdminCourseLevel {
  if (
    level === "Beginner" ||
    level === "Intermediate" ||
    level === "Advanced" ||
    level === "All Levels"
  ) {
    return level;
  }
  return "Intermediate";
}

export function slugifyText(input: string, fallback = "untitled"): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return cleaned || fallback;
}

function resolvePreviewVideoUrl(
  previewVideoPath: string | null | undefined
): string | null {
  if (!previewVideoPath) return null;
  const trimmed = previewVideoPath.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("youtube:")) return null;
  return resolvePublicMediaUrl(trimmed, "");
}

export async function getAdminCourseDetailById(
  courseIdOrMockId: string
): Promise<AdminCourseDetail | null> {
  let targetId = courseIdOrMockId;

  // Support legacy static IDs (e.g. `crs_01`) by resolving their slug in Postgres
  if (!isUuid(targetId)) {
    const legacy = getMockCourseById(targetId);
    if (!legacy) return null;
    const matchBySlug = await db.query.courses.findFirst({
      where: eq(courses.slug, legacy.slug),
      columns: { id: true },
    });
    if (!matchBySlug) return null;
    targetId = matchBySlug.id;
  }

  const row = await db.query.courses.findFirst({
    where: eq(courses.id, targetId),
    with: {
      sections: {
        orderBy: [asc(sections.position), asc(sections.createdAt)],
        with: {
          lessons: {
            orderBy: [asc(lessons.position), asc(lessons.createdAt)],
            with: {
              resources: {
                orderBy: [
                  asc(lessonResources.position),
                  asc(lessonResources.createdAt),
                ],
              },
            },
          },
        },
      },
      entitlements: {
        columns: { id: true },
      },
    },
  });

  if (!row) return null;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle ?? "",
    description: row.description,
    level: normalizeLevel(row.level),
    thumbnailPath: row.thumbnailPath ?? null,
    thumbnailUrl: resolvePublicMediaUrl(row.thumbnailPath),
    previewVideoPath: row.previewVideoPath ?? null,
    previewVideoUrl: resolvePreviewVideoUrl(row.previewVideoPath),
    previewVideoStatus: row.previewVideoStatus,
    priceCents: row.priceCents,
    polarProductId: row.polarProductId ?? "",
    status: row.status,
    sortOrder: row.sortOrder,
    ordersCount: row.entitlements.length,
    updatedAt: row.updatedAt.toISOString(),
    sections: row.sections.map((sec) => ({
      id: sec.id,
      courseId: sec.courseId,
      title: sec.title,
      position: sec.position,
      lessons: sec.lessons.map((l) => ({
        id: l.id,
        courseId: l.courseId,
        sectionId: l.sectionId,
        slug: l.slug,
        title: l.title,
        summary: l.summary ?? "",
        markdownContent: l.markdownContent ?? "",
        videoPath: l.videoPath ?? null,
        videoDurationSeconds: l.videoDurationSeconds ?? 0,
        videoStatus: l.videoStatus,
        isFreePreview: l.isFreePreview,
        position: l.position,
        resources: l.resources.map((r) => ({
          id: r.id,
          lessonId: r.lessonId,
          type: r.type,
          title: r.title,
          filePath: r.filePath ?? null,
          fileSizeBytes: r.fileSizeBytes ?? null,
          mimeType: r.mimeType ?? null,
          externalUrl: r.externalUrl ?? null,
          position: r.position,
        })),
      })),
    })),
  };
}

export async function listAdminCoursesFromDb(): Promise<AdminCourseSummary[]> {
  const rows = await db.query.courses.findMany({
    orderBy: [desc(courses.updatedAt), asc(courses.sortOrder)],
    with: {
      sections: {
        columns: { id: true },
        with: {
          lessons: {
            columns: { id: true },
          },
        },
      },
      entitlements: {
        columns: { id: true },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle ?? "",
    level: normalizeLevel(row.level),
    thumbnailUrl: resolvePublicMediaUrl(row.thumbnailPath),
    priceCents: row.priceCents,
    status: row.status,
    sectionCount: row.sections.length,
    lessonCount: row.sections.reduce((acc, s) => acc + s.lessons.length, 0),
    ordersCount: row.entitlements.length,
    updatedAt: row.updatedAt.toISOString(),
  }));
}

export async function getAdminOverviewFromDb(): Promise<AdminOverviewData> {
  const [allCourses, allUsers, allEntitlements] = await Promise.all([
    listAdminCoursesFromDb(),
    db.query.userProfiles.findMany({ columns: { id: true } }),
    db.query.entitlements.findMany({
      columns: { id: true, status: true, type: true, currentPeriodEnd: true },
    }),
  ]);

  const now = new Date();
  const activeEntitlements = allEntitlements.filter((ent) => {
    if (ent.status === "active") return true;
    if (
      ent.type === "monthly" &&
      ent.status === "canceled_at_period_end" &&
      (!ent.currentPeriodEnd || ent.currentPeriodEnd > now)
    ) {
      return true;
    }
    return false;
  }).length;

  return {
    stats: {
      totalCourses: allCourses.length,
      publishedCourses: allCourses.filter((c) => c.status === "published")
        .length,
      draftCourses: allCourses.filter((c) => c.status === "draft").length,
      archivedCourses: allCourses.filter((c) => c.status === "archived").length,
      totalSections: allCourses.reduce((acc, c) => acc + c.sectionCount, 0),
      totalLessons: allCourses.reduce((acc, c) => acc + c.lessonCount, 0),
      totalUsers: allUsers.length,
      activeEntitlements,
    },
    integrations: {
      imageKitConfigured: isImageKitConfigured(),
      polarConfigured: Boolean(process.env.POLAR_ACCESS_TOKEN?.trim()),
    },
    recentCourses: allCourses.slice(0, 6),
  };
}

export async function listAdminUsersFromDb(): Promise<AdminUserDirectoryItem[]> {
  const [users, progressRows] = await Promise.all([
    db.query.userProfiles.findMany({
      orderBy: [desc(userProfiles.createdAt)],
      with: {
        entitlements: {
          with: {
            course: {
              columns: { slug: true, title: true },
            },
          },
        },
      },
    }),
    db.query.lessonProgress.findMany({
      columns: { userId: true, completedAt: true },
    }),
  ]);

  const completedCountByUser = new Map<string, number>();
  for (const row of progressRows) {
    if (row.completedAt) {
      completedCountByUser.set(
        row.userId,
        (completedCountByUser.get(row.userId) ?? 0) + 1
      );
    }
  }

  const now = new Date();
  return users.map((user) => {
    const activeLifetime = user.entitlements.some(
      (e) => e.type === "lifetime" && e.status === "active"
    );
    const activeMonthly = user.entitlements.find(
      (e) =>
        e.type === "monthly" &&
        (e.status === "active" || e.status === "canceled_at_period_end") &&
        (!e.currentPeriodEnd || e.currentPeriodEnd > now)
    );
    const ownedCourses = user.entitlements
      .filter((e) => e.type === "course" && e.status === "active" && e.course)
      .map((e) => ({ slug: e.course!.slug, title: e.course!.title }));

    let tier: AdminUserDirectoryItem["tier"] = "free";
    if (user.role === "admin") tier = "admin";
    else if (activeLifetime) tier = "lifetime";
    else if (activeMonthly) tier = "monthly";
    else if (ownedCourses.length > 0) tier = "single";

    return {
      id: user.id,
      displayName: user.displayName,
      email: user.email,
      avatarUrl: user.avatarUrl,
      role: user.role,
      polarCustomerId: user.polarCustomerId,
      joinedAt: user.createdAt.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      }),
      tier,
      subscriptionStatus:
        activeMonthly?.status === "canceled_at_period_end"
          ? "canceled_at_period_end"
          : activeMonthly
            ? "active"
            : undefined,
      currentPeriodEnd: activeMonthly?.currentPeriodEnd
        ? activeMonthly.currentPeriodEnd.toLocaleDateString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
          })
        : null,
      ownedCourses,
      completedLessonsCount: completedCountByUser.get(user.id) ?? 0,
    };
  });
}

export async function generateUniqueCourseSlug(
  baseTitle: string,
  excludeCourseId?: string
): Promise<string> {
  const baseSlug = slugifyText(baseTitle, "draft-course");

  const existing = await db.query.courses.findFirst({
    where: eq(courses.slug, baseSlug),
    columns: { id: true },
  });

  if (!existing || existing.id === excludeCourseId) {
    return baseSlug;
  }

  return `${baseSlug}-${Date.now().toString(36)}`;
}

export async function generateUniqueLessonSlug(
  courseId: string,
  baseTitle: string,
  excludeLessonId?: string
): Promise<string> {
  const baseSlug = slugifyText(baseTitle, "untitled-lesson");
  const existingLessons = await db.query.lessons.findMany({
    where: eq(lessons.courseId, courseId),
    columns: { id: true, slug: true },
  });

  const collision = existingLessons.find(
    (l) => l.slug === baseSlug && l.id !== excludeLessonId
  );
  if (!collision) return baseSlug;

  return `${baseSlug}-${Date.now().toString(36)}`;
}

export async function deleteAdminCourseById(
  courseId: string
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  if (!isUuid(courseId)) {
    return { ok: false, status: 400, error: "Invalid course ID." };
  }

  const existingEntitlement = await db.query.entitlements.findFirst({
    where: eq(entitlements.courseId, courseId),
    columns: { id: true },
  });
  if (existingEntitlement) {
    return {
      ok: false,
      status: 409,
      error: "Courses with orders cannot be hard-deleted. Archive instead.",
    };
  }

  const deleted = await db
    .delete(courses)
    .where(eq(courses.id, courseId))
    .returning({ id: courses.id });

  if (deleted.length === 0) {
    return { ok: false, status: 404, error: "Course not found." };
  }

  return { ok: true };
}
