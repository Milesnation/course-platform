import * as React from "react";
import type { Metadata } from "next";
import { Loader2 } from "lucide-react";
import { notFound } from "next/navigation";
import { Footer } from "@/components/marketing/footer";
import { AppNavbar } from "@/components/platform/app-navbar";
import { CourseSalesClient } from "@/components/platform/course-sales-client";
import { siteConfig } from "@/config/site";
import { getCourseBySlugFromDb } from "@/db/queries";
import { normalizeLevel } from "@/lib/admin-courses";
import { getAuthenticatedProfile } from "@/lib/auth/server";
import {
  getAllLessonsForCourse,
  getPublicCourseBySlug,
  type PublicCourse,
} from "@/lib/catalog-public";
import { getCachedPublishedCourseBySlug } from "@/lib/catalog-server";
import { resolvePublicMediaUrl } from "@/lib/imagekit";
import { getAppUrl } from "@/lib/polar";

function formatDuration(seconds: number | null | undefined): string {
  const safe = Math.max(0, seconds ?? 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course =
    (await getCachedPublishedCourseBySlug(slug)) ?? getPublicCourseBySlug(slug);

  if (!course) {
    return {
      title: "Course Not Found",
      robots: { index: false, follow: false },
    };
  }

  const description = course.subtitle || course.description.slice(0, 160);
  const url = `${getAppUrl()}/courses/${course.slug}`;

  return {
    title: course.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${course.title} · ${siteConfig.name}`,
      description,
      type: "website",
      url,
    },
    twitter: {
      card: "summary_large_image",
      title: `${course.title} · ${siteConfig.name}`,
      description,
    },
  };
}

function CourseStructuredData({ course }: { course: PublicCourse }) {
  const appUrl = getAppUrl();
  const totalLessons = getAllLessonsForCourse(course).length;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.description,
    url: `${appUrl}/courses/${course.slug}`,
    provider: {
      "@type": "Organization",
      name: siteConfig.name,
      sameAs: appUrl,
    },
    instructor: {
      "@type": "Person",
      name: siteConfig.instructor.name,
    },
    educationalLevel: course.level,
    numberOfCredits: totalLessons,
    offers: {
      "@type": "Offer",
      price: (course.priceCents / 100).toFixed(2),
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url: `${appUrl}/courses/${course.slug}`,
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

async function CourseSalesContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // Fast path: cached published course from Neon Postgres
  const cachedPublished = await getCachedPublishedCourseBySlug(slug);
  if (cachedPublished) {
    return (
      <>
        <CourseStructuredData course={cachedPublished} />
        <CourseSalesClient course={cachedPublished} />
      </>
    );
  }

  // Fallback for draft/archived courses (admin preview) or seeded static fallback
  const staticFallback = getPublicCourseBySlug(slug);
  const dbCourse = await getCourseBySlugFromDb(slug);

  if (dbCourse) {
    if (dbCourse.status !== "published") {
      const profile = await getAuthenticatedProfile();
      if (profile?.role !== "admin") {
        notFound();
      }
    }

    const previewPath = dbCourse.previewVideoPath?.trim() ?? "";
    const isYoutubeTrailer = previewPath.startsWith("youtube:");
    const trailerYoutubeId = isYoutubeTrailer
      ? previewPath.slice("youtube:".length)
      : staticFallback?.trailerYoutubeId ?? "";
    const trailerVideoUrl =
      previewPath && !isYoutubeTrailer
        ? resolvePublicMediaUrl(previewPath, "")
        : undefined;

    const course: PublicCourse = {
      id: dbCourse.id,
      slug: dbCourse.slug,
      title: dbCourse.title,
      subtitle: dbCourse.subtitle ?? staticFallback?.subtitle ?? "",
      description: dbCourse.description,
      thumbnail: resolvePublicMediaUrl(
        dbCourse.thumbnailPath,
        staticFallback?.thumbnail ?? "/images/course-fullstack.jpg"
      ),
      trailerYoutubeId,
      trailerVideoUrl: trailerVideoUrl || undefined,
      priceCents: dbCourse.priceCents,
      polarProductId: dbCourse.polarProductId ?? "",
      status: dbCourse.status,
      level: normalizeLevel(dbCourse.level),
      category: staticFallback?.category ?? "Engineering",
      topics: staticFallback?.topics ?? ["web-dev"],
      updatedAt: dbCourse.updatedAt.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      }),
      ordersCount: staticFallback?.ordersCount ?? 0,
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

    return (
      <>
        <CourseStructuredData course={course} />
        <CourseSalesClient course={course} />
      </>
    );
  }

  if (!staticFallback) notFound();
  return (
    <>
      <CourseStructuredData course={staticFallback} />
      <CourseSalesClient course={staticFallback} />
    </>
  );
}

export default function CourseSalesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <React.Suspense
        fallback={
          <header className="h-16 w-full border-b border-border bg-background/85" />
        }
      >
        <AppNavbar />
      </React.Suspense>
      <main className="flex-1">
        <React.Suspense
          fallback={
            <div className="flex items-center justify-center py-28">
              <Loader2 className="size-6 animate-spin text-primary" />
            </div>
          }
        >
          <CourseSalesContent params={params} />
        </React.Suspense>
      </main>
      <Footer />
    </div>
  );
}
