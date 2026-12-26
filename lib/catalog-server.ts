import { cacheLife, cacheTag } from "next/cache";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { courses, entitlements, lessons, sections } from "@/db/schema";
import { normalizeLevel } from "@/lib/admin-courses";
import {
  getPublicCourseBySlug,
  PUBLIC_COURSES,
  type PublicCourse,
} from "@/lib/catalog-public";
import { resolvePublicMediaUrl } from "@/lib/imagekit";

function formatDuration(seconds: number | null | undefined): string {
  const safe = Math.max(0, seconds ?? 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function mapDbCourseToPublicCourse(
  row: {
    id: string;
    slug: string;
    title: string;
    subtitle: string | null;
    description: string;
    level: string;
    thumbnailPath: string | null;
    previewVideoPath: string | null;
    priceCents: number;
    polarProductId: string | null;
    status: "draft" | "published" | "archived";
    updatedAt: Date;
    sections: {
      id: string;
      title: string;
      lessons: {
        id: string;
        slug: string;
        title: string;
        summary: string | null;
        videoDurationSeconds: number | null;
        isFreePreview: boolean;
        videoStatus: "none" | "processing" | "ready" | "failed";
      }[];
    }[];
  }
): PublicCourse {
  const staticMeta = getPublicCourseBySlug(row.slug);
  const previewPath = row.previewVideoPath?.trim() ?? "";
  const isYoutubeTrailer = previewPath.startsWith("youtube:");
  const trailerYoutubeId = isYoutubeTrailer
    ? previewPath.slice("youtube:".length)
    : staticMeta?.trailerYoutubeId ?? "";
  const trailerVideoUrl =
    previewPath && !isYoutubeTrailer
      ? resolvePublicMediaUrl(previewPath, "")
      : undefined;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle ?? staticMeta?.subtitle ?? "",
    description: row.description,
    thumbnail: resolvePublicMediaUrl(
      row.thumbnailPath,
      staticMeta?.thumbnail ?? "/images/course-fullstack.jpg"
    ),
    trailerYoutubeId,
    trailerVideoUrl: trailerVideoUrl || undefined,
    priceCents: row.priceCents,
    polarProductId: row.polarProductId ?? "",
    status: row.status,
    level: normalizeLevel(row.level),
    category: staticMeta?.category ?? "Engineering",
    topics: staticMeta?.topics ?? ["web-dev"],
    updatedAt: row.updatedAt.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    }),
    ordersCount: staticMeta?.ordersCount ?? 0,
    sections: row.sections.map((sec) => ({
      id: sec.id,
      title: sec.title,
      lessons: sec.lessons.map((l) => ({
        id: l.id,
        slug: l.slug,
        title: l.title,
        summary: l.summary ?? "",
        duration: formatDuration(l.videoDurationSeconds),
        durationSeconds: l.videoDurationSeconds ?? 0,
        isFreePreview: l.isFreePreview,
        videoStatus: l.videoStatus === "failed" ? "none" : l.videoStatus,
      })),
    })),
  };
}

/**
 * Cached public catalog of published courses (Next.js 16.5 `'use cache'`).
 * Invalidated on-demand via `revalidateTag('courses', ...)` whenever Admin
 * creates, edits, publishes, archives, or reorders courses or lessons.
 */
export async function getCachedPublishedCourses(): Promise<PublicCourse[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("courses");

  try {
    const rows = await db.query.courses.findMany({
      where: eq(courses.status, "published"),
      orderBy: [asc(courses.sortOrder), asc(courses.createdAt)],
      with: {
        sections: {
          orderBy: [asc(sections.position), asc(sections.createdAt)],
          with: {
            lessons: {
              orderBy: [asc(lessons.position), asc(lessons.createdAt)],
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
      },
    });

    if (rows.length === 0) {
      return PUBLIC_COURSES;
    }

    return rows.map(mapDbCourseToPublicCourse);
  } catch (error) {
    console.error("getCachedPublishedCourses failed, falling back:", error);
    return PUBLIC_COURSES;
  }
}

/**
 * Cached single published course by slug for public sales pages & metadata.
 */
export async function getCachedPublishedCourseBySlug(
  slug: string
): Promise<PublicCourse | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("courses", `course:${slug}`);

  try {
    const row = await db.query.courses.findFirst({
      where: eq(courses.slug, slug),
      with: {
        sections: {
          orderBy: [asc(sections.position), asc(sections.createdAt)],
          with: {
            lessons: {
              orderBy: [asc(lessons.position), asc(lessons.createdAt)],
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
      },
    });

    if (!row || row.status !== "published") {
      return null;
    }

    return mapDbCourseToPublicCourse(row);
  } catch (error) {
    console.error(`getCachedPublishedCourseBySlug(${slug}) failed:`, error);
    return getPublicCourseBySlug(slug) ?? null;
  }
}

/**
 * Lightweight list of published course slugs + lastModified timestamps for sitemap.ts.
 */
export async function getCachedPublishedCourseSlugs(): Promise<
  { slug: string; updatedAt: Date }[]
> {
  "use cache";
  cacheLife("hours");
  cacheTag("courses");

  try {
    const rows = await db.query.courses.findMany({
      where: eq(courses.status, "published"),
      columns: { slug: true, updatedAt: true },
      orderBy: [asc(courses.sortOrder), asc(courses.createdAt)],
    });
    if (rows.length > 0) return rows;
  } catch (error) {
    console.error("getCachedPublishedCourseSlugs failed:", error);
  }

  return PUBLIC_COURSES.map((c) => ({
    slug: c.slug,
    updatedAt: new Date(),
  }));
}

/**
 * Loads all published courses plus any unpublished courses directly owned
 * by `userId` (ensuring buyers keep dashboard access even if a course is unpublished).
 */
export async function getDashboardCoursesForUser(
  userId?: string | null
): Promise<PublicCourse[]> {
  const published = await getCachedPublishedCourses();
  if (!userId) return published;

  try {
    const directEntitlements = await db.query.entitlements.findMany({
      where: eq(entitlements.userId, userId),
      columns: { type: true, status: true, courseId: true },
    });

    const publishedIds = new Set(published.map((c) => c.id));
    const missingOwnedCourseIds = Array.from(
      new Set(
        directEntitlements
          .filter(
            (e) =>
              e.type === "course" &&
              e.status === "active" &&
              e.courseId &&
              !publishedIds.has(e.courseId)
          )
          .map((e) => e.courseId!)
      )
    );

    if (missingOwnedCourseIds.length === 0) {
      return published;
    }

    const unpublishedOwnedRows = await db.query.courses.findMany({
      where: inArray(courses.id, missingOwnedCourseIds),
      with: {
        sections: {
          orderBy: [asc(sections.position), asc(sections.createdAt)],
          with: {
            lessons: {
              orderBy: [asc(lessons.position), asc(lessons.createdAt)],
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
      },
    });

    return [...unpublishedOwnedRows.map(mapDbCourseToPublicCourse), ...published];
  } catch (error) {
    console.error("getDashboardCoursesForUser failed:", error);
    return published;
  }
}
