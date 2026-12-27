"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Lock,
  Play,
  PlayCircle,
} from "lucide-react";
import { useDemoSession } from "@/components/demo-session-provider";
import { CheckoutButton } from "@/components/platform/checkout-button";
import { ImageKitVideoPlayer } from "@/components/platform/imagekit-video-player";
import { ManagedVideoPlayer } from "@/components/platform/managed-video-player";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { formatUsd } from "@/config/site";
import {
  canAccessLessonMock,
  getAllLessonsForCourse,
  getCourseDurationLabel,
  type PublicCourse,
  ownsCourseMock,
} from "@/lib/catalog-public";
import { cn } from "@/lib/utils";

export function CourseSalesClient({ course }: { course: PublicCourse }) {
  const {
    accessMode,
    ownedSingleSlugs,
    completedLessonIds,
    completedLessonSlugs,
  } = useDemoSession();
  const [openSections, setOpenSections] = React.useState<string[]>(
    course.sections.map((s) => s.id)
  );
  const [trailerPlaying, setTrailerPlaying] = React.useState(false);
  const [checkoutError, setCheckoutError] = React.useState<string | null>(null);

  const allLessons = getAllLessonsForCourse(course);
  const firstLesson = allLessons[0];
  const owned = ownsCourseMock(accessMode, course.slug, ownedSingleSlugs);
  const hasAllAccess =
    accessMode === "lifetime" ||
    accessMode === "monthly" ||
    accessMode === "admin";
  const isLessonDone = (l: { id: string; slug: string }) =>
    completedLessonIds.includes(l.id) || completedLessonSlugs.includes(l.slug);
  const doneCount = allLessons.filter(isLessonDone).length;
  const pct =
    allLessons.length > 0
      ? Math.round((doneCount / allLessons.length) * 100)
      : 0;

  const toggleSection = (id: string) => {
    setOpenSections((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <Link
        href="/courses"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" strokeWidth={1.75} />
        All courses
      </Link>

      {/* Main 2-column layout: Course Details + Sticky Purchase / Progress Card */}
      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_360px] lg:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
            <Badge variant="outline">{course.level}</Badge>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <BookOpen className="size-3.5 text-primary" strokeWidth={1.75} />
              {allLessons.length} lessons
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <Clock className="size-3.5 text-primary" strokeWidth={1.75} />
              {getCourseDurationLabel(course)}
            </span>
            <span>Updated {course.updatedAt}</span>
          </div>

          <h1 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-foreground sm:text-4xl">
            {course.title}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
            {course.description}
          </p>

          {/* Dedicated Course Preview Trailer / Cover */}
          <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-[#030612]">
            <div className="relative aspect-video w-full">
              {course.trailerVideoUrl ? (
                trailerPlaying ? (
                  course.trailerVideoUrl.includes("imagekit.io") ? (
                    <ImageKitVideoPlayer
                      src={course.trailerVideoUrl}
                      poster={course.thumbnail}
                      title={course.title}
                      description={course.subtitle}
                      autoPlay
                    />
                  ) : (
                    <ManagedVideoPlayer
                      src={course.trailerVideoUrl}
                      poster={course.thumbnail}
                      autoPlay
                      className="absolute inset-0 h-full w-full bg-black object-contain"
                    />
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => setTrailerPlaying(true)}
                    className="group relative flex h-full w-full items-center justify-center cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={course.thumbnail}
                      alt={`${course.title} preview trailer`}
                      className="absolute inset-0 h-full w-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#040714]/80 via-[#040714]/20 to-transparent" />
                    <div className="relative z-10 flex flex-col items-center gap-3">
                      <span className="btn-luminous flex size-16 items-center justify-center rounded-full">
                        <Play className="ml-0.5 size-6 fill-current" />
                      </span>
                      <span className="rounded-full border border-white/15 bg-black/60 px-3.5 py-1 text-xs font-medium text-white backdrop-blur-md">
                        Watch course trailer
                      </span>
                    </div>
                  </button>
                )
              ) : (
                <div className="relative h-full w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#040714]/65 via-transparent to-transparent" />
                </div>
              )}
            </div>
          </div>

          {/* Full Curriculum Tree */}
          <div className="mt-12">
            <div className="flex items-baseline justify-between">
              <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground sm:text-2xl">
                Course curriculum
              </h2>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {course.sections.length} sections · {allLessons.length} lessons
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {course.sections.map((section) => {
                const isOpen = openSections.includes(section.id);
                const sectionDone = section.lessons.filter(isLessonDone).length;

                return (
                  <div
                    key={section.id}
                    className="overflow-hidden rounded-2xl border border-border bg-card"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggleSection(section.id)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-card-elevated/60 cursor-pointer"
                    >
                      <div>
                        <span className="text-sm font-semibold text-foreground">
                          {section.title}
                        </span>
                        <span className="ml-2.5 font-mono text-xs tabular-nums text-muted-foreground">
                          {owned
                            ? `${sectionDone}/${section.lessons.length} done`
                            : `${section.lessons.length} lessons`}
                        </span>
                      </div>
                      <ChevronDown
                        className={cn(
                          "size-4 text-muted-foreground transition-transform duration-200",
                          isOpen && "rotate-180"
                        )}
                      />
                    </button>

                    {isOpen && (
                      <div className="divide-y divide-border border-t border-border">
                        {section.lessons.map((lesson) => {
                          const accessible = canAccessLessonMock(
                            accessMode,
                            course.slug,
                            lesson,
                            ownedSingleSlugs
                          );
                          const completed = isLessonDone(lesson);

                          return (
                            <Link
                              key={lesson.id}
                              href={`/courses/${course.slug}/lessons/${lesson.slug}`}
                              className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-secondary/50"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                {completed ? (
                                  <CheckCircle2
                                    className="size-4 shrink-0 text-success"
                                    strokeWidth={1.75}
                                  />
                                ) : accessible ? (
                                  <PlayCircle
                                    className="size-4 shrink-0 text-primary"
                                    strokeWidth={1.75}
                                  />
                                ) : (
                                  <Lock
                                    className="size-4 shrink-0 text-muted-foreground/70"
                                    strokeWidth={1.75}
                                  />
                                )}
                                <span
                                  className={cn(
                                    "truncate text-sm",
                                    accessible
                                      ? "font-medium text-foreground"
                                      : "text-muted-foreground"
                                  )}
                                >
                                  {lesson.title}
                                </span>
                                {lesson.isFreePreview && !owned && (
                                  <Badge
                                    variant="preview"
                                    className="px-2 py-0 text-[10px]"
                                  >
                                    Free Preview
                                  </Badge>
                                )}
                              </div>

                              <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                                {lesson.duration}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Sticky Ownership-Aware Action Card */}
        <aside className="lg:sticky lg:top-24">
          <Card className="panel-featured">
            <CardHeader className="pb-4">
              {owned ? (
                <>
                  <Badge variant="success" className="w-fit text-[11px]">
                    {accessMode === "lifetime"
                      ? "Included in Lifetime"
                      : accessMode === "monthly"
                        ? "Included in Monthly"
                        : accessMode === "admin"
                          ? "Instructor Access"
                          : "Course Owned"}
                  </Badge>
                  <CardTitle className="mt-3 text-xl">
                    Ready to continue
                  </CardTitle>
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        {doneCount} of {allLessons.length} lessons complete
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-foreground">
                        {pct}%
                      </span>
                    </div>
                    <Progress value={pct} />
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-4xl font-semibold tabular-nums text-foreground">
                      {formatUsd(course.priceCents)}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      one-time
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    Own this course forever, or unlock the entire catalog with
                    Monthly ($50/mo) or Lifetime ($250).
                  </p>
                </>
              )}
            </CardHeader>

            <CardContent className="space-y-3">
              {checkoutError && (
                <div
                  role="alert"
                  className="rounded-xl border border-destructive/35 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                >
                  {checkoutError}
                </div>
              )}

              {owned ? (
                <>
                  {firstLesson && (
                    <Link
                      href={`/courses/${course.slug}/lessons/${firstLesson.slug}`}
                      className={cn(
                        buttonVariants({ variant: "luminous", size: "lg" }),
                        "w-full"
                      )}
                    >
                      {doneCount > 0 ? "Continue Watching" : "Start Course"}
                    </Link>
                  )}
                  {accessMode === "monthly" && (
                    <CheckoutButton
                      plan="lifetime"
                      courseId={course.id}
                      courseSlug={course.slug}
                      variant="glass"
                      size="default"
                      className="w-full"
                      onError={setCheckoutError}
                    >
                      Upgrade to Lifetime ($250)
                    </CheckoutButton>
                  )}
                  {!hasAllAccess && (
                    <>
                      <CheckoutButton
                        plan="monthly"
                        courseId={course.id}
                        courseSlug={course.slug}
                        variant="glass"
                        size="default"
                        className="w-full"
                        onError={setCheckoutError}
                      >
                        Subscribe Monthly — $50/mo
                      </CheckoutButton>
                      <CheckoutButton
                        plan="lifetime"
                        courseId={course.id}
                        courseSlug={course.slug}
                        variant="outline"
                        size="default"
                        className="w-full"
                        onError={setCheckoutError}
                      >
                        Unlock All Courses — $250 Lifetime
                      </CheckoutButton>
                    </>
                  )}
                </>
              ) : (
                <>
                  <CheckoutButton
                    plan="course"
                    courseId={course.id}
                    courseSlug={course.slug}
                    variant="luminous"
                    size="lg"
                    className="w-full"
                    onError={setCheckoutError}
                  >
                    Buy this Course — {formatUsd(course.priceCents)}
                  </CheckoutButton>
                  <CheckoutButton
                    plan="monthly"
                    courseId={course.id}
                    courseSlug={course.slug}
                    variant="glass"
                    size="default"
                    className="w-full"
                    onError={setCheckoutError}
                  >
                    Subscribe Monthly — $50/mo
                  </CheckoutButton>
                  <CheckoutButton
                    plan="lifetime"
                    courseId={course.id}
                    courseSlug={course.slug}
                    variant="outline"
                    size="default"
                    className="w-full"
                    onError={setCheckoutError}
                  >
                    Get Lifetime All-Access — $250
                  </CheckoutButton>
                </>
              )}

              <ul className="mt-4 space-y-2.5 border-t border-border pt-4 text-xs text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Check className="size-3.5 text-primary shrink-0" />
                  Adaptive 1080p streaming with automatic resume
                </li>
                <li className="flex items-center gap-2">
                  <Check className="size-3.5 text-primary shrink-0" />
                  Written Markdown notes &amp; downloadable source code
                </li>
                <li className="flex items-center gap-2">
                  <Check className="size-3.5 text-primary shrink-0" />
                  Free preview lessons watchable without an account
                </li>
              </ul>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
