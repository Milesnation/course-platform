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
import { Footer } from "@/components/marketing/footer";
import { AppNavbar } from "@/components/platform/app-navbar";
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
  getPublicCourseBySlug,
  LEARNING_TOPICS,
  PUBLIC_COURSES,
  ownsCourseMock,
} from "@/lib/catalog-public";
import { getRecommendedCourses } from "@/lib/recommendations";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const {
    user,
    isLoading,
    accessMode,
    ownedSingleSlugs,
    completedLessonIds,
    watchedCourseSlugs,
    preferredTopics,
    togglePreferredTopic,
    lastWatched,
    isSaving,
    saveError,
    clearSaveError,
  } = useDemoSession();

  const myCourses = PUBLIC_COURSES.filter((c) =>
    ownsCourseMock(accessMode, c.slug, ownedSingleSlugs)
  );

  const recommended = React.useMemo(
    () =>
      getRecommendedCourses({
        watchedCourseSlugs,
        completedLessonIds,
        preferredTopics,
      }).slice(0, 3),
    [watchedCourseSlugs, completedLessonIds, preferredTopics]
  );

  const resumeCourse = lastWatched
    ? getPublicCourseBySlug(lastWatched.courseSlug)
    : undefined;
  const resumeLessons = resumeCourse ? getAllLessonsForCourse(resumeCourse) : [];
  const resumeLesson =
    resumeCourse && lastWatched
      ? resumeLessons.find((l) => l.slug === lastWatched.lessonSlug) ??
        resumeLessons[0]
      : undefined;
  const resumeDoneCount = resumeLessons.filter((l) =>
    completedLessonIds.includes(l.id)
  ).length;
  const resumePct =
    resumeLessons.length > 0
      ? Math.round((resumeDoneCount / resumeLessons.length) * 100)
      : 0;

  const firstName = user?.displayName?.split(/\s+/)[0] || "there";

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <AppNavbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          {isLoading ? (
            <div className="flex items-center justify-center py-24">
              <Loader2 className="size-6 animate-spin text-primary" />
            </div>
          ) : (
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
                                {resumeDoneCount} of {resumeLessons.length}{" "}
                                complete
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
                      Watch free preview lessons on any course below, or unlock
                      single courses, Monthly, or Lifetime access.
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
                  <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {myCourses.map((course) => {
                      const lessons = getAllLessonsForCourse(course);
                      const done = lessons.filter((l) =>
                        completedLessonIds.includes(l.id)
                      ).length;
                      const pct =
                        lessons.length > 0
                          ? Math.round((done / lessons.length) * 100)
                          : 0;
                      const nextIncomplete =
                        lessons.find((l) => !completedLessonIds.includes(l.id)) ??
                        lessons[0];

                      return (
                        <SpotlightCard key={course.id}>
                          <div className="flex h-full flex-col">
                            <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-[#050918]">
                              <Image
                                src={course.thumbnail}
                                alt={course.title}
                                fill
                                sizes="(max-width: 768px) 100vw, 360px"
                                className="object-cover"
                              />
                              {pct === 100 && (
                                <div className="absolute left-3 top-3">
                                  <Badge
                                    variant="success"
                                    className="bg-[#061812]/85 text-[11px]"
                                  >
                                    <CheckCircle2 className="size-3" />
                                    Completed
                                  </Badge>
                                </div>
                              )}
                            </div>

                            <CardHeader className="pb-3">
                              <CardTitle className="text-base">
                                {course.title}
                              </CardTitle>
                              <CardDescription className="line-clamp-2 text-xs">
                                {course.subtitle}
                              </CardDescription>
                            </CardHeader>

                            <CardContent className="mt-auto pb-4">
                              <div className="flex items-center justify-between text-xs">
                                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                                  <BookOpen className="size-3.5 text-primary" />
                                  {done} / {lessons.length} lessons
                                </span>
                                <span className="font-mono font-semibold tabular-nums text-foreground">
                                  {pct}%
                                </span>
                              </div>
                              <Progress value={pct} className="mt-2" />
                            </CardContent>

                            <CardFooter className="border-t border-border pt-4">
                              {nextIncomplete && (
                                <Link
                                  href={`/courses/${course.slug}/lessons/${nextIncomplete.slug}`}
                                  className={cn(
                                    buttonVariants({
                                      variant: "secondary",
                                      size: "sm",
                                    }),
                                    "w-full"
                                  )}
                                >
                                  {done === 0
                                    ? "Start course"
                                    : pct === 100
                                      ? "Review course"
                                      : "Continue watching"}
                                </Link>
                              )}
                            </CardFooter>
                          </div>
                        </SpotlightCard>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Recommended For You — Personalized from Watch History & Saved Topics */}
              <section className="mt-14">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h2 className="inline-flex items-center gap-2 text-xl font-semibold tracking-[-0.02em] text-foreground">
                      <Sparkles
                        className="size-4 text-primary"
                        strokeWidth={1.75}
                      />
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

                {/* Interactive Topic Preferences (persisted to Neon Postgres) */}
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
                        {selected && (
                          <Check className="size-3" strokeWidth={2.2} />
                        )}
                        {topic.label}
                      </button>
                    );
                  })}
                  {isSaving && (
                    <span className="text-xs text-muted-foreground">
                      Saving...
                    </span>
                  )}
                </div>

                <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-3">
                  {recommended.map(({ course, reason }) => {
                    const owned = ownsCourseMock(
                      accessMode,
                      course.slug,
                      ownedSingleSlugs
                    );
                    const firstLesson = getAllLessonsForCourse(course)[0];
                    return (
                      <SpotlightCard key={course.id}>
                        <div className="flex h-full flex-col">
                          <Link
                            href={`/courses/${course.slug}`}
                            className="relative block aspect-[16/9] w-full overflow-hidden border-b border-border bg-[#050918]"
                          >
                            <Image
                              src={course.thumbnail}
                              alt={course.title}
                              fill
                              sizes="(max-width: 768px) 100vw, 360px"
                              className="object-cover"
                            />
                          </Link>

                          <div className="flex flex-1 flex-col justify-between p-5">
                            <div>
                              <p className="text-[11px] font-medium text-primary">
                                {reason}
                              </p>
                              <p className="mt-1 text-sm font-semibold text-foreground">
                                {course.title}
                              </p>
                              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                                {course.subtitle}
                              </p>
                            </div>

                            <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                              {owned ? (
                                <span className="text-xs font-medium text-success">
                                  Unlocked
                                </span>
                              ) : (
                                <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                                  {formatUsd(course.priceCents)}
                                </span>
                              )}
                              <Link
                                href={
                                  owned && firstLesson
                                    ? `/courses/${course.slug}/lessons/${firstLesson.slug}`
                                    : `/courses/${course.slug}`
                                }
                                className={cn(
                                  buttonVariants({ variant: "ghost", size: "sm" })
                                )}
                              >
                                {owned ? "Watch" : "Preview"}
                                <ArrowRight className="size-3.5" />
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
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
