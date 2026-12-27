import * as React from "react";
import type { Metadata } from "next";
import { Loader2 } from "lucide-react";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { LessonPlayerShell } from "@/components/platform/lesson-player-shell";
import { db } from "@/db";
import { hasUserCourseAccessBySlugFromDb } from "@/db/queries";
import {
  courses,
  entitlements,
  lessonProgress,
  lessonResources,
  lessons,
  sections,
} from "@/db/schema";
import { normalizeLevel } from "@/lib/admin-courses";
import { getAuthenticatedProfile } from "@/lib/auth/server";
import {
  getAllLessonsForCourse,
  getPublicCourseBySlug,
  type LessonPlayerData,
  type PublicCourse,
} from "@/lib/catalog-public";
import { hasDirectCourseEntitlement } from "@/lib/entitlements";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};
import {
  buildLessonHlsManifestUrl,
  createSignedImageKitUrl,
  extractImageKitRelativePath,
  isImageKitConfigured,
  resolvePublicMediaUrl,
} from "@/lib/imagekit";
import { getCourseBySlug } from "@/lib/mock-data";

function formatDuration(seconds: number | null | undefined): string {
  const safe = Math.max(0, seconds ?? 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "File";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function safeHostname(url: string | null | undefined): string {
  if (!url) return "Link";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Link";
  }
}

async function LessonPlayerContent({
  params,
}: {
  params: Promise<{ slug: string; lessonSlug: string }>;
}) {
  const { slug, lessonSlug } = await params;
  const mockCourse = getCourseBySlug(slug);
  const staticPublicCourse = getPublicCourseBySlug(slug);

  const dbCourse = await db.query.courses.findFirst({
    where: eq(courses.slug, slug),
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
    },
  });

  if (dbCourse) {
    const dbLesson = dbCourse.sections
      .flatMap((s) => s.lessons)
      .find((l) => l.slug === lessonSlug);

    if (!dbLesson) notFound();

    const profile = await getAuthenticatedProfile();
    let authorizedOnServer = dbLesson.isFreePreview;

    if (dbCourse.status !== "published") {
      if (!profile) {
        notFound();
      }
      if (profile.role !== "admin") {
        const userEntitlements = await db.query.entitlements.findMany({
          where: eq(entitlements.userId, profile.id),
          columns: {
            type: true,
            status: true,
            courseId: true,
            currentPeriodEnd: true,
          },
        });
        if (!hasDirectCourseEntitlement(userEntitlements, dbCourse.id)) {
          notFound();
        }
        authorizedOnServer = true;
      } else {
        authorizedOnServer = true;
      }
    } else if (!authorizedOnServer && profile) {
      authorizedOnServer =
        profile.role === "admin" ||
        (await hasUserCourseAccessBySlugFromDb(profile.id, slug));
    }

    let initialWatchedSeconds = 0;
    if (profile && authorizedOnServer) {
      const progressRow = await db.query.lessonProgress.findFirst({
        where: and(
          eq(lessonProgress.userId, profile.id),
          eq(lessonProgress.lessonId, dbLesson.id)
        ),
        columns: { watchedSeconds: true },
      });
      initialWatchedSeconds = progressRow?.watchedSeconds ?? 0;
    }

    const mockLessonMatch = mockCourse
      ? getAllLessonsForCourse(mockCourse).find((l) => l.slug === lessonSlug)
      : undefined;

    const publicCourse: PublicCourse = {
      id: dbCourse.id,
      slug: dbCourse.slug,
      title: dbCourse.title,
      subtitle: dbCourse.subtitle ?? staticPublicCourse?.subtitle ?? "",
      description: dbCourse.description,
      thumbnail: resolvePublicMediaUrl(
        dbCourse.thumbnailPath,
        staticPublicCourse?.thumbnail ?? "/images/course-fullstack.jpg"
      ),
      trailerYoutubeId: staticPublicCourse?.trailerYoutubeId ?? "",
      priceCents: dbCourse.priceCents,
      polarProductId: dbCourse.polarProductId ?? "",
      status: dbCourse.status,
      level: normalizeLevel(dbCourse.level),
      category: staticPublicCourse?.category ?? "Engineering",
      topics: staticPublicCourse?.topics ?? ["web-dev"],
      updatedAt: dbCourse.updatedAt.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      }),
      ordersCount: staticPublicCourse?.ordersCount ?? 0,
      sections: dbCourse.sections.map((sec) => ({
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

    let youtubeId: string | undefined;
    let hlsManifestUrl: string | undefined;
    let signedVideoUrl: string | undefined;

    if (authorizedOnServer && dbLesson.videoPath) {
      if (dbLesson.videoPath.startsWith("youtube:")) {
        youtubeId = dbLesson.videoPath.slice("youtube:".length);
      } else {
        const relativePath = extractImageKitRelativePath(dbLesson.videoPath);
        if (relativePath && isImageKitConfigured()) {
          hlsManifestUrl = buildLessonHlsManifestUrl(relativePath) ?? undefined;
          signedVideoUrl = createSignedImageKitUrl({
            path: relativePath,
            expiresInSeconds: 300,
          });
        }
      }
    }

    const lessonPayload: LessonPlayerData = {
      id: dbLesson.id,
      slug: dbLesson.slug,
      title: dbLesson.title,
      summary: dbLesson.summary ?? "",
      duration: formatDuration(dbLesson.videoDurationSeconds),
      durationSeconds: dbLesson.videoDurationSeconds ?? 0,
      isFreePreview: dbLesson.isFreePreview,
      videoStatus:
        dbLesson.videoStatus === "failed" ? "none" : dbLesson.videoStatus,
      authorizedOnServer,
      initialWatchedSeconds,
      ...(authorizedOnServer
        ? {
            youtubeId,
            hlsManifestUrl,
            signedVideoUrl,
            whatYouLearn: mockLessonMatch?.whatYouLearn ?? [],
            markdownNotes:
              dbLesson.markdownContent ?? mockLessonMatch?.markdownNotes ?? "",
            codeSnippet: mockLessonMatch?.codeSnippet,
            resources: dbLesson.resources.map((res) => ({
              id: res.id,
              type: res.type,
              title: res.title,
              meta:
                res.type === "file"
                  ? formatFileSize(res.fileSizeBytes)
                  : safeHostname(res.externalUrl),
              ...(res.type === "link" && res.externalUrl
                ? { url: res.externalUrl }
                : {}),
            })),
          }
        : {}),
    };

    return <LessonPlayerShell course={publicCourse} lesson={lessonPayload} />;
  }

  // Fallback for courses not yet in Postgres
  if (!mockCourse || !staticPublicCourse) notFound();

  const fullLesson = getAllLessonsForCourse(mockCourse).find(
    (l) => l.slug === lessonSlug
  );
  if (!fullLesson) notFound();

  let authorizedOnServer = fullLesson.isFreePreview;
  if (!authorizedOnServer) {
    const profile = await getAuthenticatedProfile();
    if (profile) {
      authorizedOnServer =
        profile.role === "admin" ||
        (await hasUserCourseAccessBySlugFromDb(profile.id, slug));
    }
  }

  const lessonPayload: LessonPlayerData = {
    id: fullLesson.id,
    slug: fullLesson.slug,
    title: fullLesson.title,
    summary: fullLesson.summary,
    duration: fullLesson.duration,
    durationSeconds: fullLesson.durationSeconds,
    isFreePreview: fullLesson.isFreePreview,
    videoStatus: fullLesson.videoStatus,
    authorizedOnServer,
    ...(authorizedOnServer
      ? {
          youtubeId: fullLesson.youtubeId,
          whatYouLearn: fullLesson.whatYouLearn,
          markdownNotes: fullLesson.markdownNotes,
          codeSnippet: fullLesson.codeSnippet,
          resources: fullLesson.resources.map((res) => ({
            id: res.id,
            type: res.type,
            title: res.title,
            meta: res.meta,
            ...(res.type === "link" ? { url: res.url } : {}),
          })),
        }
      : {}),
  };

  return <LessonPlayerShell course={staticPublicCourse} lesson={lessonPayload} />;
}

export default function LessonPlayerPage({
  params,
}: {
  params: Promise<{ slug: string; lessonSlug: string }>;
}) {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      }
    >
      <LessonPlayerContent params={params} />
    </React.Suspense>
  );
}
