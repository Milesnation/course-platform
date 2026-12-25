import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  courses,
  entitlements,
  lessonResources,
  lessons,
  sections,
} from "@/db/schema";
import {
  getCourseById as getMockCourseById,
  getCourseBySlug as getMockCourseBySlug,
  MOCK_COURSES,
  type MockCourse,
} from "@/lib/mock-data";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

function formatDuration(seconds: number | null | undefined): string {
  const safe = Math.max(0, seconds ?? 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function normalizeLevel(
  level: string | null | undefined
): MockCourse["level"] {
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

function extractYoutubeId(videoPath: string | null | undefined): string {
  if (!videoPath) return "Sklc_fQBmcs";
  return videoPath.startsWith("youtube:")
    ? videoPath.slice("youtube:".length)
    : videoPath;
}

type DbCourseWithRelations = NonNullable<
  Awaited<ReturnType<typeof queryDbCourseWithRelations>>
>;

async function queryDbCourseWithRelations(courseId: string) {
  return db.query.courses.findFirst({
    where: eq(courses.id, courseId),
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
      entitlements: {
        columns: { id: true },
      },
    },
  });
}

export function mapDbCourseToMockCourse(
  row: DbCourseWithRelations
): MockCourse {
  const mockFallback = getMockCourseBySlug(row.slug);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle:
      row.subtitle ??
      "Draft course subtitle — click Edit to add sections and lessons.",
    description: row.description,
    thumbnail: row.thumbnailPath || "/images/course-fullstack.jpg",
    trailerYoutubeId: extractYoutubeId(row.previewVideoPath),
    priceCents: row.priceCents,
    polarProductId: row.polarProductId ?? "",
    status: row.status,
    level: normalizeLevel(row.level),
    category: mockFallback?.category ?? "Web Development",
    topics: mockFallback?.topics ?? ["web-dev"],
    updatedAt: row.updatedAt.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    }),
    ordersCount: row.entitlements?.length ?? 0,
    sections: row.sections.map((section) => ({
      id: section.id,
      title: section.title,
      lessons: section.lessons.map((lesson) => ({
        id: lesson.id,
        slug: lesson.slug,
        title: lesson.title,
        summary: lesson.summary ?? "",
        duration: formatDuration(lesson.videoDurationSeconds),
        durationSeconds: lesson.videoDurationSeconds ?? 0,
        youtubeId: extractYoutubeId(lesson.videoPath),
        isFreePreview: lesson.isFreePreview,
        videoStatus:
          lesson.videoStatus === "failed" ? "none" : lesson.videoStatus,
        whatYouLearn: [],
        markdownNotes: lesson.markdownContent ?? "",
        resources: lesson.resources.map((res) => ({
          id: res.id,
          type: res.type,
          title: res.title,
          meta: res.type === "file" ? "File" : "Link",
          url: res.externalUrl ?? "",
        })),
      })),
    })),
  };
}

/**
 * Resolves a course for the Admin Editor by either static catalog ID (e.g. `crs_01`)
 * or a Postgres-persisted course UUID (including newly created draft courses).
 */
export async function getAdminCourseById(
  courseId: string
): Promise<MockCourse | undefined> {
  const mockMatch = getMockCourseById(courseId);
  if (mockMatch) return mockMatch;

  if (!isUuid(courseId)) return undefined;

  const dbRow = await queryDbCourseWithRelations(courseId);
  if (!dbRow) return undefined;

  return mapDbCourseToMockCourse(dbRow);
}

/**
 * Returns newly created DB-persisted courses (such as drafts) alongside
 * the seeded catalog so create-then-edit survives navigation and refreshes.
 */
export async function listAdminCoursesSummary() {
  const dbCourses = await db.query.courses.findMany({
    orderBy: [desc(courses.createdAt)],
    with: {
      sections: {
        orderBy: [asc(sections.position)],
        with: {
          lessons: {
            orderBy: [asc(lessons.position)],
            columns: {
              id: true,
              slug: true,
              title: true,
              summary: true,
              videoDurationSeconds: true,
              isFreePreview: true,
              videoStatus: true,
            },
          },
        },
      },
      entitlements: {
        columns: { id: true },
      },
    },
  });

  const mockSlugs = new Set(MOCK_COURSES.map((c) => c.slug));
  const customDbCourses = dbCourses
    .filter((c) => !mockSlugs.has(c.slug))
    .map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      subtitle:
        row.subtitle ??
        "Draft course subtitle — click Edit to add sections and lessons.",
      description: row.description,
      thumbnail: row.thumbnailPath || "/images/course-fullstack.jpg",
      trailerYoutubeId: extractYoutubeId(row.previewVideoPath),
      priceCents: row.priceCents,
      polarProductId: row.polarProductId ?? "",
      status: row.status,
      level: normalizeLevel(row.level),
      category: "Web Development",
      topics: ["web-dev"] as MockCourse["topics"],
      updatedAt: "Just now",
      ordersCount: row.entitlements.length,
      sections: row.sections.map((section) => ({
        id: section.id,
        title: section.title,
        lessons: section.lessons.map((lesson) => ({
          id: lesson.id,
          slug: lesson.slug,
          title: lesson.title,
          summary: lesson.summary ?? "",
          duration: formatDuration(lesson.videoDurationSeconds),
          durationSeconds: lesson.videoDurationSeconds ?? 0,
          isFreePreview: lesson.isFreePreview,
          videoStatus:
            lesson.videoStatus === "failed"
              ? ("none" as const)
              : lesson.videoStatus,
        })),
      })),
    }));

  return {
    customDbCourses,
    dbEntitlementsBySlug: new Map(
      dbCourses.map((c) => [c.slug, c.entitlements.length])
    ),
  };
}

export async function generateUniqueCourseSlug(baseTitle: string): Promise<string> {
  const baseSlug =
    baseTitle
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "draft-course";

  const existing = await db.query.courses.findFirst({
    where: eq(courses.slug, baseSlug),
    columns: { id: true },
  });

  if (!existing && !MOCK_COURSES.some((c) => c.slug === baseSlug)) {
    return baseSlug;
  }

  return `${baseSlug}-${Date.now().toString(36)}`;
}

export async function deleteAdminCourseById(courseId: string): Promise<
  | { ok: true }
  | { ok: false; status: number; error: string }
> {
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
