"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Play,
  Search,
  Sparkles,
} from "lucide-react";
import { useDemoSession } from "@/components/demo-session-provider";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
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
  getCourseDurationLabel,
  LEARNING_TOPICS,
  type PublicCourse,
  ownsCourseMock,
} from "@/lib/catalog-public";
import { getRecommendedCourses } from "@/lib/recommendations";
import { cn } from "@/lib/utils";

const LEVELS = [
  "All",
  "Beginner",
  "All Levels",
  "Intermediate",
  "Advanced",
] as const;

export function CoursesCatalogClient({ courses }: { courses: PublicCourse[] }) {
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "recommended" ? "recommended" : "all";

  const {
    user,
    accessMode,
    ownedSingleSlugs,
    completedLessonIds,
    completedLessonSlugs,
    watchedCourseSlugs,
    preferredTopics,
    togglePreferredTopic,
    isSaving,
    saveError,
    clearSaveError,
  } = useDemoSession();

  const [tab, setTab] = React.useState<"all" | "recommended">(initialTab);
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState<string>("All");
  const [level, setLevel] = React.useState<(typeof LEVELS)[number]>("All");

  const categories = React.useMemo(
    () => ["All", ...Array.from(new Set(courses.map((c) => c.category)))],
    [courses]
  );

  const effectiveTab = user ? tab : "all";

  const recommendations = React.useMemo(
    () =>
      getRecommendedCourses({
        watchedCourseSlugs,
        completedLessonIds,
        preferredTopics,
        courses,
      }),
    [watchedCourseSlugs, completedLessonIds, preferredTopics, courses]
  );

  const displayedItems: { course: PublicCourse; reason?: string }[] =
    React.useMemo(() => {
      const q = query.trim().toLowerCase();
      const base =
        effectiveTab === "recommended"
          ? recommendations.map((r) => ({ course: r.course, reason: r.reason }))
          : courses.map((course) => ({ course }));

      return base.filter(({ course }) => {
        const matchesCategory =
          category === "All" || course.category === category;
        const matchesLevel = level === "All" || course.level === level;
        const matchesQuery =
          !q ||
          course.title.toLowerCase().includes(q) ||
          course.subtitle.toLowerCase().includes(q) ||
          course.category.toLowerCase().includes(q);
        return matchesCategory && matchesLevel && matchesQuery;
      });
    }, [effectiveTab, recommendations, courses, query, category, level]);

  const isLessonDone = React.useCallback(
    (l: { id: string; slug: string }) =>
      completedLessonIds.includes(l.id) || completedLessonSlugs.includes(l.slug),
    [completedLessonIds, completedLessonSlugs]
  );

  return (
    <main className="flex-1 py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* Header & Search */}
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground sm:text-4xl">
              Courses
            </h1>
            <p className="mt-2 text-base text-muted-foreground">
              Focused courses built from real production work. Watch free
              preview lessons anytime.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses..."
              className="h-10 w-full rounded-xl border border-input bg-card pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring/40"
            />
          </div>
        </div>

        {/* Signed-in Tabs: All Courses vs Recommended for You */}
        {user && (
          <div className="mt-8 border-b border-border">
            <div role="tablist" aria-label="Course views" className="flex gap-6">
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === "all"}
                onClick={() => setTab("all")}
                className={cn(
                  "relative pb-3 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-t-md",
                  effectiveTab === "all"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                All courses
                {effectiveTab === "all" && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === "recommended"}
                onClick={() => setTab("recommended")}
                className={cn(
                  "relative inline-flex items-center gap-1.5 pb-3 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-t-md",
                  effectiveTab === "recommended"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Sparkles
                  className={cn(
                    "size-3.5",
                    effectiveTab === "recommended"
                      ? "text-primary"
                      : "text-muted-foreground"
                  )}
                  strokeWidth={1.75}
                />
                Recommended
                {effectiveTab === "recommended" && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
                )}
              </button>
            </div>
          </div>
        )}

        {/* Personalized Interests Selector when on Recommended Tab */}
        {user && effectiveTab === "recommended" && (
          <div className="mt-6 rounded-2xl border border-border bg-card/65 p-5">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-semibold text-foreground">
                Tailor your recommendations
              </p>
              <p className="text-xs text-muted-foreground">
                {isSaving
                  ? "Saving preferences..."
                  : "Ranked from your watch history and selected topics"}
              </p>
            </div>
            {saveError && (
              <div
                role="alert"
                className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-destructive/35 bg-destructive/10 px-3 py-2 text-xs text-destructive"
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
            <div className="mt-3.5 flex flex-wrap gap-2">
              {LEARNING_TOPICS.map((topic) => {
                const selected = preferredTopics.includes(topic.id);
                return (
                  <button
                    key={topic.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => togglePreferredTopic(topic.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      selected
                        ? "border-border-strong bg-primary/16 text-primary"
                        : "border-border bg-background/70 text-muted-foreground hover:border-border-strong hover:text-foreground"
                    )}
                  >
                    {selected && <Check className="size-3" strokeWidth={2.2} />}
                    {topic.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Category & Level Filters */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  category === cat
                    ? "border-border-strong bg-primary/15 text-primary"
                    : "border-border bg-card/70 text-muted-foreground hover:text-foreground"
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by level"
            value={level}
            onChange={(e) =>
              setLevel(e.target.value as (typeof LEVELS)[number])
            }
            className="h-9 w-fit rounded-xl border border-border bg-card px-3 text-xs font-medium text-foreground focus:border-border-strong focus:outline-none cursor-pointer"
          >
            {LEVELS.map((item) => (
              <option key={item} value={item} className="bg-popover">
                {item === "All" ? "Level: All" : item}
              </option>
            ))}
          </select>
        </div>

        {/* Course Grid */}
        {courses.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-border bg-card p-12 text-center">
            <p className="text-base font-medium text-foreground">
              No published courses yet
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {user?.role === "admin"
                ? "Publish a course in Admin Studio and it will appear here automatically."
                : "New courses are being prepared — check back soon."}
            </p>
            {user?.role === "admin" && (
              <Link
                href="/admin/courses"
                className={cn(
                  buttonVariants({ variant: "luminous", size: "sm" }),
                  "mt-5"
                )}
              >
                Open Admin Studio
              </Link>
            )}
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-border bg-card p-12 text-center">
            <p className="text-sm font-medium text-foreground">
              No courses match your current filters
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("All");
                setLevel("All");
              }}
              className="mt-3 text-xs font-medium text-primary hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-5 lg:grid-cols-3 lg:gap-6">
            {displayedItems.map(({ course, reason }) => {
              const lessons = getAllLessonsForCourse(course);
              const firstLesson = lessons[0];
              const owned = ownsCourseMock(
                accessMode,
                course.slug,
                ownedSingleSlugs
              );
              const doneCount = lessons.filter(isLessonDone).length;
              const pct =
                lessons.length > 0
                  ? Math.round((doneCount / lessons.length) * 100)
                  : 0;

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
                        sizes="(max-width: 768px) 50vw, (max-width: 1200px) 50vw, 360px"
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#040714]/80 via-transparent to-transparent" />
                      <div className="absolute left-2 top-2 flex items-center gap-2 sm:left-3.5 sm:top-3.5">
                        {owned ? (
                          <Badge
                            variant="success"
                            className="bg-[#061812]/80 px-1.5 py-0.5 text-[10px] backdrop-blur-md sm:px-2.5 sm:text-[11px]"
                          >
                            <CheckCircle2 className="size-2.5 sm:size-3" />
                            Unlocked
                          </Badge>
                        ) : (
                          <Badge
                            variant="luminous"
                            className="hidden border-white/15 bg-[#070c1f]/75 text-[11px] text-white sm:inline-flex"
                          >
                            <Play className="size-3 fill-current text-[#84a9ff]" />
                            Free Preview
                          </Badge>
                        )}
                      </div>
                      <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[10px] text-white/85 sm:bottom-3 sm:left-3.5 sm:right-3.5 sm:text-[11px]">
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums sm:gap-1.5">
                          <BookOpen
                            className="size-3 text-[#84a9ff] sm:size-3.5"
                            strokeWidth={1.75}
                          />
                          {lessons.length} {lessons.length === 1 ? "lesson" : "lessons"}
                        </span>
                        <span className="hidden items-center gap-1.5 font-mono tabular-nums sm:inline-flex">
                          <Clock
                            className="size-3.5 text-[#84a9ff]"
                            strokeWidth={1.75}
                          />
                          {getCourseDurationLabel(course)}
                        </span>
                      </div>
                    </Link>

                    <CardHeader className="flex-1 p-3 pb-2.5 sm:p-6 sm:pb-4">
                      {reason ? (
                        <p className="mb-1 line-clamp-1 text-[10px] font-medium text-primary sm:mb-1.5 sm:text-[11px]">
                          {reason}
                        </p>
                      ) : (
                        <div className="mb-1 flex items-center justify-between gap-1 text-[10px] text-muted-foreground sm:text-[11px]">
                          <span className="truncate">{course.category}</span>
                          <span className="shrink-0">{course.level}</span>
                        </div>
                      )}
                      <Link
                        href={`/courses/${course.slug}`}
                        className="transition-colors hover:text-primary"
                      >
                        <CardTitle className="line-clamp-2 text-[13px] leading-snug sm:text-base lg:text-[1.05rem]">
                          {course.title}
                        </CardTitle>
                      </Link>
                      <CardDescription className="mt-1 line-clamp-2 text-[11px] leading-relaxed sm:mt-1.5 sm:text-sm">
                        {course.subtitle}
                      </CardDescription>

                      {owned && (
                        <div className="mt-3 space-y-1 sm:mt-4 sm:space-y-1.5">
                          <div className="flex items-center justify-between text-[10px] sm:text-[11px]">
                            <span className="text-muted-foreground">
                              Progress
                            </span>
                            <span className="font-mono tabular-nums text-foreground">
                              {pct}%
                            </span>
                          </div>
                          <Progress value={pct} />
                        </div>
                      )}
                    </CardHeader>

                    <CardFooter className="flex items-center justify-between gap-1.5 border-t border-border px-3 py-2.5 sm:px-6 sm:py-4">
                      {owned ? (
                        <span className="text-[11px] font-medium text-success sm:text-xs">
                          {doneCount}/{lessons.length}
                          <span className="hidden sm:inline"> completed</span>
                        </span>
                      ) : (
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-mono text-sm font-semibold tabular-nums text-foreground sm:text-lg">
                            {formatUsd(course.priceCents)}
                          </span>
                          <span className="hidden text-xs text-muted-foreground sm:inline">
                            one-time
                          </span>
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <Link
                          href={`/courses/${course.slug}`}
                          className={cn(
                            buttonVariants({ variant: "ghost", size: "sm" }),
                            "hidden sm:inline-flex"
                          )}
                        >
                          Details
                        </Link>
                        {firstLesson ? (
                          <Link
                            href={`/courses/${course.slug}/lessons/${firstLesson.slug}`}
                            className={cn(
                              buttonVariants({
                                variant: owned ? "luminous" : "secondary",
                                size: "sm",
                              }),
                              "h-7 px-2.5 text-[11px] sm:h-8 sm:px-3 sm:text-xs"
                            )}
                          >
                            {owned ? "Continue" : "Watch"}
                          </Link>
                        ) : (
                          <Link
                            href={`/courses/${course.slug}`}
                            className={cn(
                              buttonVariants({ variant: "secondary", size: "sm" }),
                              "h-7 px-2.5 text-[11px] sm:hidden"
                            )}
                          >
                            View
                          </Link>
                        )}
                      </div>
                    </CardFooter>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
