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
  type LessonPlayerData,
  type PublicCourse,
} from "@/lib/catalog-public";
import { hasDirectCourseEntitlement } from "@/lib/entitlements";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};
import {
  buildLessonHlsManifestUrl,
  buildLessonVideoBaseUrl,
  createSignedImageKitUrl,
  extractImageKitRelativePath,
  isImageKitConfigured,
  resolvePublicMediaUrl,
} from "@/lib/imagekit";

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

  if (!dbCourse) {
    notFound();
  }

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

  const publicCourse: PublicCourse = {
    id: dbCourse.id,
    slug: dbCourse.slug,
    title: dbCourse.title,
    subtitle: dbCourse.subtitle ?? "",
    description: dbCourse.description,
    thumbnail: resolvePublicMediaUrl(
      dbCourse.thumbnailPath,
      "/images/course-fullstack.jpg"
    ),
    priceCents: dbCourse.priceCents,
    polarProductId: dbCourse.polarProductId ?? "",
    status: dbCourse.status,
    level: normalizeLevel(dbCourse.level),
    category: "Engineering",
    topics: ["web-dev"],
    updatedAt: dbCourse.updatedAt.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    }),
    ordersCount: 0,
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

  let videoSourceUrl: string | undefined;
  let hlsManifestUrl: string | undefined;
  let signedVideoUrl: string | undefined;

  if (authorizedOnServer && dbLesson.videoPath) {
    const relativePath = extractImageKitRelativePath(dbLesson.videoPath);
    if (relativePath && isImageKitConfigured()) {
      videoSourceUrl = buildLessonVideoBaseUrl(relativePath) ?? undefined;
      hlsManifestUrl = buildLessonHlsManifestUrl(relativePath) ?? undefined;
      signedVideoUrl = createSignedImageKitUrl({
        path: relativePath,
        expiresInSeconds: 300,
      });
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
          videoSourceUrl,
          hlsManifestUrl,
          signedVideoUrl,
          whatYouLearn: [],
          markdownNotes: dbLesson.markdownContent ?? "",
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
