"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Loader2,
  Play,
  Sparkles,
} from "lucide-react";
import { useDemoSession } from "@/components/demo-session-provider";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { formatUsd } from "@/config/site";
import {
  getAllLessonsForCourse,
  LEARNING_TOPICS,
  type PublicCourse,
  ownsCourseMock,
} from "@/lib/catalog-public";
import { getRecommendedCourses } from "@/lib/recommendations";
import { cn } from "@/lib/utils";

export function DashboardClient({ courses }: { courses: PublicCourse[] }) {
  const {
    user,
    isLoading,
    accessMode,
    ownedSingleSlugs,
    completedLessonIds,
    completedLessonSlugs,
    watchedCourseSlugs,
    preferredTopics,
    togglePreferredTopic,
    lastWatched,
    isSaving,
    saveError,
    clearSaveError,
  } = useDemoSession();

  const isLessonDone = React.useCallback(
    (l: { id: string; slug: string }) =>
      completedLessonIds.includes(l.id) || completedLessonSlugs.includes(l.slug),
    [completedLessonIds, completedLessonSlugs]
  );

  const myCourses = React.useMemo(
    () =>
      courses.filter((c) => {
        if (c.status !== "published") {
          return ownedSingleSlugs.includes(c.slug) || accessMode === "admin";
        }
        return ownsCourseMock(accessMode, c.slug, ownedSingleSlugs);
      }),
    [courses, accessMode, ownedSingleSlugs]
  );

  const publishedCourses = React.useMemo(
    () => courses.filter((c) => c.status === "published"),
    [courses]
  );

  const recommended = React.useMemo(
    () =>
      getRecommendedCourses({
        watchedCourseSlugs,
        completedLessonIds,
        preferredTopics,
        courses: publishedCourses,
      }).slice(0, 3),
    [watchedCourseSlugs, completedLessonIds, preferredTopics, publishedCourses]
  );

  const resumeCourse = lastWatched
    ? courses.find((c) => c.slug === lastWatched.courseSlug)
    : undefined;
  const resumeLessons = resumeCourse ? getAllLessonsForCourse(resumeCourse) : [];
  const resumeLesson =
    resumeCourse && lastWatched
      ? resumeLessons.find((l) => l.slug === lastWatched.lessonSlug) ??
        resumeLessons[0]
      : undefined;
  const resumeDoneCount = resumeLessons.filter(isLessonDone).length;
  const resumePct =
    resumeLessons.length > 0
      ? Math.round((resumeDoneCount / resumeLessons.length) * 100)
      : 0;

  const firstName = user?.displayName?.split(/\s+/)[0] || "there";

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {user?.email
              ? `Signed in as ${user.email}`
              : "Pick up where you left off or explore the catalog."}
          </p>
        </div>
        <Badge
          variant={accessMode === "visitor" ? "outline" : "preview"}
          className="w-fit text-xs"
        >
          {accessMode === "lifetime"
            ? "Lifetime All-Access"
            : accessMode === "monthly"
              ? "Monthly All-Access · Active"
              : accessMode === "admin"
                ? "Instructor / Admin"
                : accessMode === "single"
                  ? `${myCourses.length} Owned Courses`
                  : "Free Account"}
        </Badge>
      </div>

      {/* Continue Watching Banner */}
      {resumeCourse && resumeLesson && lastWatched && (
        <section aria-label="Continue watching" className="mt-8">
          <SpotlightCard className="panel-featured overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr]">
              <div className="relative aspect-video w-full bg-[#050918] lg:aspect-auto lg:min-h-[210px]">
                <Image
                  src={resumeCourse.thumbnail}
                  alt={resumeCourse.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 340px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#040714]/80 via-transparent to-transparent" />
                <span className="absolute bottom-3 left-3 rounded-full border border-white/15 bg-black/60 px-2.5 py-0.5 font-mono text-[11px] text-white backdrop-blur-md">
                  Resume at {lastWatched.timestampLabel}
                </span>
              </div>

              <div className="flex flex-col justify-between p-6 sm:p-7">
                <div>
                  <span className="text-xs font-medium text-primary">
                    Continue watching · {resumeCourse.title}
                  </span>
                  <h2 className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-foreground">
                    {resumeLesson.globalIndex}. {resumeLesson.title}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                    {resumeLesson.summary}
                  </p>
                </div>

                <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="w-full max-w-xs space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        {resumeDoneCount} of {resumeLessons.length} complete
                      </span>
                      <span className="font-mono tabular-nums text-foreground">
                        {resumePct}%
                      </span>
                    </div>
                    <Progress value={resumePct} />
                  </div>

                  <Link
                    href={`/courses/${resumeCourse.slug}/lessons/${resumeLesson.slug}`}
                    className={cn(
                      buttonVariants({
                        variant: "luminous",
                        size: "default",
                      }),
                      "shrink-0"
                    )}
                  >
                    <Play className="size-4 fill-current" />
                    Resume lesson
                  </Link>
                </div>
              </div>
            </div>
          </SpotlightCard>
        </section>
      )}

      {/* My Courses */}
      <section className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
            My courses
          </h2>
          <Link
            href="/courses"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:opacity-80"
          >
            Full catalog
            <ArrowRight className="size-3.5" />
          </Link>
        </div>

        {myCourses.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-border bg-card p-10 text-center">
            <p className="text-sm font-medium text-foreground">
              You haven&apos;t unlocked a course yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Watch free preview lessons on any course below, or unlock single
              courses, Monthly, or Lifetime access.
            </p>
            <Link
              href="/courses"
              className={cn(
                buttonVariants({ variant: "luminous", size: "default" }),
                "mt-5"
              )}
            >
              Browse Courses
            </Link>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-6">
            {myCourses.map((course) => {
              const lessons = getAllLessonsForCourse(course);
              const done = lessons.filter(isLessonDone).length;
              const pct =
                lessons.length > 0
                  ? Math.round((done / lessons.length) * 100)
                  : 0;
              const nextIncomplete =
                lessons.find((l) => !isLessonDone(l)) ?? lessons[0];
              const primaryHref = nextIncomplete
                ? `/courses/${course.slug}/lessons/${nextIncomplete.slug}`
                : `/courses/${course.slug}`;

              return (
                <SpotlightCard
                  key={course.id}
                  className="group transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex h-full flex-col">
                    <Link
                      href={primaryHref}
                      className="relative block aspect-[16/9] w-full overflow-hidden border-b border-border bg-[#050918]"
                    >
                      <Image
                        src={course.thumbnail}
                        alt={course.title}
                        fill
                        sizes="(max-width: 768px) 50vw, 360px"
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                      {pct === 100 && (
                        <div className="absolute left-2 top-2 sm:left-3 sm:top-3">
                          <Badge
                            variant="success"
                            className="bg-[#061812]/85 px-1.5 py-0.5 text-[10px] sm:px-2.5 sm:text-[11px]"
                          >
                            <CheckCircle2 className="size-2.5 sm:size-3" />
                            Completed
                          </Badge>
                        </div>
                      )}
                      {course.status !== "published" && (
                        <div className="absolute right-2 top-2 sm:right-3 sm:top-3">
                          <Badge
                            variant="warning"
                            className="bg-black/75 px-1.5 py-0.5 text-[10px]"
                          >
                            Archived
                          </Badge>
                        </div>
                      )}
                    </Link>

                    <CardHeader className="p-3 pb-2 sm:p-6 sm:pb-3">
                      <Link
                        href={primaryHref}
                        className="transition-colors hover:text-primary"
                      >
                        <CardTitle className="line-clamp-2 text-[13px] leading-snug sm:text-base">
                          {course.title}
                        </CardTitle>
                      </Link>
                      <CardDescription className="mt-1 line-clamp-2 text-[11px] leading-relaxed sm:text-xs">
                        {course.subtitle}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="mt-auto px-3 pb-3 sm:px-6 sm:pb-4">
                      <div className="flex items-center justify-between text-[11px] sm:text-xs">
                        <span className="inline-flex items-center gap-1 text-muted-foreground sm:gap-1.5">
                          <BookOpen className="size-3 text-primary sm:size-3.5" />
                          {done}/{lessons.length}
                          <span className="hidden sm:inline">
                            {" "}
                            {lessons.length === 1 ? "lesson" : "lessons"}
                          </span>
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-foreground">
                          {pct}%
                        </span>
                      </div>
                      <Progress value={pct} className="mt-1.5 sm:mt-2" />
                    </CardContent>

                    <CardFooter className="border-t border-border px-3 py-2.5 sm:px-6 sm:py-4">
                      <Link
                        href={primaryHref}
                        className={cn(
                          buttonVariants({
                            variant: "secondary",
                            size: "sm",
                          }),
                          "h-7 w-full text-[11px] sm:h-8 sm:text-xs"
                        )}
                      >
                        {!nextIncomplete
                          ? "View course"
                          : done === 0
                            ? "Start course"
                            : pct === 100
                              ? "Review course"
                              : "Continue"}
                      </Link>
                    </CardFooter>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        )}
      </section>

      {/* Recommended For You */}
      <section className="mt-14">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="inline-flex items-center gap-2 text-xl font-semibold tracking-[-0.02em] text-foreground">
              <Sparkles className="size-4 text-primary" strokeWidth={1.75} />
              Recommended for you
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Select topics you like or watch lessons to refine your
              recommendations.
            </p>
          </div>
          <Link
            href="/courses?tab=recommended"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:opacity-80"
          >
            See all recommendations
            <ArrowRight className="size-3.5" />
          </Link>
        </div>

        {saveError && (
          <div
            role="alert"
            className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-destructive/35 bg-destructive/10 px-3.5 py-2 text-xs text-destructive"
          >
            <span>{saveError}</span>
            <button
              type="button"
              onClick={clearSaveError}
              className="shrink-0 font-medium underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {LEARNING_TOPICS.map((topic) => {
            const selected = preferredTopics.includes(topic.id);
            return (
              <button
                key={topic.id}
                type="button"
                aria-pressed={selected}
                onClick={() => void togglePreferredTopic(topic.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  selected
                    ? "border-border-strong bg-primary/16 text-primary"
                    : "border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground"
                )}
              >
                {selected && <Check className="size-3" strokeWidth={2.2} />}
                {topic.label}
              </button>
            );
          })}
          {isSaving && (
            <span className="text-xs text-muted-foreground">Saving...</span>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-6">
          {recommended.map(({ course, reason }) => {
            const owned = ownsCourseMock(
              accessMode,
              course.slug,
              ownedSingleSlugs
            );
            const firstLesson = getAllLessonsForCourse(course)[0];
            const actionHref =
              owned && firstLesson
                ? `/courses/${course.slug}/lessons/${firstLesson.slug}`
                : `/courses/${course.slug}`;
            return (
              <SpotlightCard
                key={course.id}
                className="group transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex h-full flex-col">
                  <Link
                    href={`/courses/${course.slug}`}
                    className="relative block aspect-[16/9] w-full overflow-hidden border-b border-border bg-[#050918]"
                  >
                    <Image
                      src={course.thumbnail}
                      alt={course.title}
                      fill
                      sizes="(max-width: 768px) 50vw, 360px"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-3 sm:p-5">
                    <div>
                      <p className="line-clamp-1 text-[10px] font-medium text-primary sm:text-[11px]">
                        {reason}
                      </p>
                      <Link
                        href={`/courses/${course.slug}`}
                        className="mt-1 block transition-colors hover:text-primary"
                      >
                        <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground sm:text-sm">
                          {course.title}
                        </p>
                      </Link>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground sm:mt-1.5 sm:text-xs">
                        {course.subtitle}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-border pt-2.5 sm:mt-5 sm:pt-4">
                      {owned ? (
                        <span className="text-[11px] font-medium text-success sm:text-xs">
                          Unlocked
                        </span>
                      ) : (
                        <span className="font-mono text-xs font-semibold tabular-nums text-foreground sm:text-sm">
                          {formatUsd(course.priceCents)}
                        </span>
                      )}
                      <Link
                        href={actionHref}
                        className={cn(
                          buttonVariants({ variant: "ghost", size: "sm" }),
                          "h-7 px-2 text-[11px] sm:h-8 sm:px-3 sm:text-xs"
                        )}
                      >
                        {owned ? "Watch" : "Preview"}
                        <ArrowRight className="size-3 sm:size-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </section>
    </>
  );
}
