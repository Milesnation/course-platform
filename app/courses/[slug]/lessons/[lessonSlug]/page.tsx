import * as React from "react";
import { Loader2 } from "lucide-react";
import { notFound } from "next/navigation";
import { LessonPlayerShell } from "@/components/platform/lesson-player-shell";
import { hasUserCourseAccessBySlugFromDb } from "@/db/queries";
import { getAuthenticatedProfile } from "@/lib/auth/server";
import {
  getAllLessonsForCourse,
  getPublicCourseBySlug,
  type LessonPlayerData,
} from "@/lib/catalog-public";
import { getCourseBySlug } from "@/lib/mock-data";

async function LessonPlayerContent({
  params,
}: {
  params: Promise<{ slug: string; lessonSlug: string }>;
}) {
  const { slug, lessonSlug } = await params;
  const fullCourse = getCourseBySlug(slug);
  const publicCourse = getPublicCourseBySlug(slug);
  if (!fullCourse || !publicCourse) notFound();

  const fullLesson = getAllLessonsForCourse(fullCourse).find(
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

  // Only serialize protected video IDs, notes, code snippets, and resource links
  // when the server has verified the lesson is a free preview or the viewer is entitled.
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
