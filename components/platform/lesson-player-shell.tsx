"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  ListVideo,
  Loader2,
  Lock,
  PlayCircle,
  Search,
  X,
} from "lucide-react";
import { useDemoSession } from "@/components/demo-session-provider";
import { CheckoutButton } from "@/components/platform/checkout-button";
import { HlsVideoPlayer } from "@/components/platform/hls-video-player";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { BrandMark } from "@/components/ui/brand-mark";
import { Button, buttonVariants } from "@/components/ui/button";
import { MarkdownRenderer } from "@/components/ui/markdown-renderer";
import { Progress } from "@/components/ui/progress";
import { UserMenu } from "@/components/ui/user-menu";
import { formatUsd } from "@/config/site";
import {
  canAccessLessonMock,
  type DemoAccessMode,
  getAllLessonsForCourse,
  type LessonPlayerData,
  type LessonResourceItem,
  type PublicCourse,
} from "@/lib/catalog-public";
import { cn } from "@/lib/utils";

interface LessonPlayerShellProps {
  course: PublicCourse;
  lesson: LessonPlayerData;
}

function extractFilenameFromHeader(
  disposition: string | null,
  fallback: string
): string {
  if (!disposition) return fallback;
  const match = disposition.match(/filename="?([^";]+)"?/i);
  return match?.[1]?.trim() || fallback;
}

function CircularProgressRing({ percentage }: { percentage: number }) {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative flex size-20 shrink-0 items-center justify-center">
      <svg
        className="size-20 -rotate-90"
        viewBox="0 0 80 80"
        aria-hidden="true"
      >
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          className="text-secondary"
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="text-primary transition-[stroke-dashoffset] duration-300 ease-out"
        />
      </svg>
      <span className="absolute font-mono text-sm font-semibold tabular-nums text-foreground">
        {percentage}%
      </span>
    </div>
  );
}

export function LessonPlayerShell({ course, lesson }: LessonPlayerShellProps) {
  const {
    user,
    accessMode,
    setAccessMode,
    ownedSingleSlugs,
    completedLessonIds,
    completedLessonSlugs,
    toggleLessonComplete,
    setLastWatched,
    isSaving,
    saveError,
    clearSaveError,
  } = useDemoSession();

  const [activeTab, setActiveTab] = React.useState<"overview" | "resources">(
    "overview"
  );
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchFocused, setSearchFocused] = React.useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);
  const [openSections, setOpenSections] = React.useState<string[]>(
    course.sections.map((s) => s.id)
  );
  const [downloadingId, setDownloadingId] = React.useState<string | null>(null);
  const [downloadNotice, setDownloadNotice] = React.useState<string | null>(
    null
  );
  const [downloadError, setDownloadError] = React.useState<string | null>(null);
  const [checkoutError, setCheckoutError] = React.useState<string | null>(null);

  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const lastSavedSecondRef = React.useRef<number>(
    lesson.initialWatchedSeconds ?? 0
  );
  const lastSyncTimestampRef = React.useRef<number>(0);
  const autoCompletedRef = React.useRef<boolean>(false);

  const flatLessons = React.useMemo(
    () => getAllLessonsForCourse(course),
    [course]
  );

  const currentIdx = flatLessons.findIndex((l) => l.id === lesson.id);
  const currentLessonMeta = flatLessons[currentIdx];
  const prevLesson = currentIdx > 0 ? flatLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < flatLessons.length - 1
      ? flatLessons[currentIdx + 1]
      : null;

  // Protected fields are only present when authorizedOnServer is true.
  // Admins can still toggle the preview tier dropdown to inspect the locked view.
  const hasAccess =
    lesson.authorizedOnServer &&
    (user?.role === "admin"
      ? canAccessLessonMock(accessMode, course.slug, lesson, ownedSingleSlugs)
      : true);

  const isLessonDone = React.useCallback(
    (item: { id: string; slug: string }) =>
      completedLessonIds.includes(item.id) ||
      completedLessonSlugs.includes(item.slug),
    [completedLessonIds, completedLessonSlugs]
  );

  const isCompleted = isLessonDone(lesson);
  const completedCount = flatLessons.filter((l) => isLessonDone(l)).length;
  const progressPct =
    flatLessons.length > 0
      ? Math.round((completedCount / flatLessons.length) * 100)
      : 0;

  React.useEffect(() => {
    lastSavedSecondRef.current = lesson.initialWatchedSeconds ?? 0;
    lastSyncTimestampRef.current = 0;
    autoCompletedRef.current = isCompleted;
  }, [lesson.id, lesson.initialWatchedSeconds, isCompleted]);

  const formatClock = React.useCallback((sec: number) => {
    const safe = Math.max(0, Math.round(sec));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }, []);

  const persistPlaybackProgress = React.useCallback(
    (seconds: number, forceComplete = false) => {
      if (!hasAccess || !user) return;
      const rounded = Math.max(0, Math.round(seconds));
      lastSavedSecondRef.current = rounded;
      lastSyncTimestampRef.current = Date.now();
      void setLastWatched({
        courseSlug: course.slug,
        lessonSlug: lesson.slug,
        timestampLabel: formatClock(rounded),
        watchedSeconds: rounded,
      });
      if (forceComplete && !autoCompletedRef.current && !isCompleted) {
        autoCompletedRef.current = true;
        void toggleLessonComplete(lesson.id, {
          courseSlug: course.slug,
          lessonSlug: lesson.slug,
        });
      }
    },
    [
      hasAccess,
      user,
      course.slug,
      lesson.id,
      lesson.slug,
      isCompleted,
      setLastWatched,
      toggleLessonComplete,
      formatClock,
    ]
  );

  // Flush playback position via sendBeacon when user hides/leaves the tab
  React.useEffect(() => {
    if (!hasAccess || !user) return;

    const flushWithBeacon = () => {
      const video = videoRef.current;
      if (!video || !Number.isFinite(video.currentTime)) return;
      const seconds = Math.max(0, Math.round(video.currentTime));
      if (Math.abs(seconds - lastSavedSecondRef.current) < 2) return;
      lastSavedSecondRef.current = seconds;
      const payload = JSON.stringify({
        courseSlug: course.slug,
        lessonSlug: lesson.slug,
        watchedSeconds: seconds,
      });
      if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/progress", blob);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushWithBeacon();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", flushWithBeacon);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", flushWithBeacon);
    };
  }, [hasAccess, user, course.slug, lesson.slug]);

  const handleVideoLoadedMetadata = (
    e: React.SyntheticEvent<HTMLVideoElement>
  ) => {
    const video = e.currentTarget;
    const resumeAt = lesson.initialWatchedSeconds ?? 0;
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    if (resumeAt > 2 && (duration === 0 || resumeAt < duration * 0.95)) {
      video.currentTime = resumeAt;
    }
  };

  const handleVideoTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    if (!Number.isFinite(video.currentTime)) return;
    const currentTime = video.currentTime;
    const duration =
      Number.isFinite(video.duration) && video.duration > 0
        ? video.duration
        : lesson.durationSeconds;

    const reached90Pct =
      duration > 0 && currentTime / duration >= 0.9 && !autoCompletedRef.current;

    const now = Date.now();
    if (reached90Pct) {
      persistPlaybackProgress(currentTime, true);
    } else if (
      now - lastSyncTimestampRef.current >= 10_000 &&
      Math.abs(currentTime - lastSavedSecondRef.current) >= 3
    ) {
      persistPlaybackProgress(currentTime, false);
    }
  };

  const handleVideoPause = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    if (!Number.isFinite(video.currentTime)) return;
    if (Math.abs(video.currentTime - lastSavedSecondRef.current) >= 2) {
      persistPlaybackProgress(video.currentTime, false);
    }
  };

  const handleVideoEnded = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    const finalSeconds = Number.isFinite(video.duration)
      ? video.duration
      : video.currentTime;
    persistPlaybackProgress(finalSeconds, true);
  };

  const searchResults = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return flatLessons.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.sectionTitle.toLowerCase().includes(q)
    );
  }, [flatLessons, searchQuery]);

  const toggleSection = (id: string) => {
    setOpenSections((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const handleDownloadResource = async (resource: LessonResourceItem) => {
    setDownloadError(null);
    setDownloadNotice(null);
    setDownloadingId(resource.id);

    try {
      const res = await fetch(
        `/api/media/download/${encodeURIComponent(resource.id)}`,
        { credentials: "same-origin" }
      );

      if (!res.ok) {
        let message = `Could not download ${resource.title} (HTTP ${res.status}).`;
        try {
          const data = (await res.json()) as { error?: string };
          if (typeof data.error === "string" && data.error.trim().length > 0) {
            message = data.error;
          }
        } catch {
          // Ignore JSON parse errors on non-JSON failure responses
        }
        setDownloadError(message);
        return;
      }

      const blob = await res.blob();
      const filename = extractFilenameFromHeader(
        res.headers.get("content-disposition"),
        resource.title
      );
      const objectUrl = URL.createObjectURL(blob);
      try {
        const anchor = document.createElement("a");
        anchor.href = objectUrl;
        anchor.download = filename;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      }

      setDownloadNotice(`Downloaded ${filename}`);
      window.setTimeout(() => setDownloadNotice(null), 3000);
    } catch {
      setDownloadError(
        `Network error while downloading ${resource.title}. Please try again.`
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const resources = lesson.resources ?? [];
  const whatYouLearn = lesson.whatYouLearn ?? [];

  const renderCurriculumTree = () => (
    <div className="flex flex-col gap-5">
      <div>
        <Link
          href={`/courses/${course.slug}`}
          className="text-base font-semibold tracking-[-0.015em] text-foreground hover:text-primary transition-colors"
        >
          {course.title}
        </Link>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {course.subtitle}
        </p>
      </div>

      <div className="space-y-4">
        {course.sections.map((section) => {
          const isOpen = openSections.includes(section.id);
          const sectionCompleted = section.lessons.filter((l) =>
            isLessonDone(l)
          ).length;

          return (
            <div key={section.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleSection(section.id)}
                className="flex w-full items-center justify-between gap-2 py-1.5 text-left cursor-pointer"
              >
                <span className="text-xs font-semibold text-foreground">
                  {section.title}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                  {sectionCompleted}/{section.lessons.length}
                  <ChevronDown
                    className={cn(
                      "size-3.5 transition-transform duration-200",
                      isOpen && "rotate-180"
                    )}
                  />
                </span>
              </button>

              {isOpen && (
                <div className="mt-1.5 space-y-1">
                  {section.lessons.map((item) => {
                    const meta = flatLessons.find((f) => f.id === item.id);
                    const isActive = item.id === lesson.id;
                    const itemDone = isLessonDone(item);
                    const itemAccessible = canAccessLessonMock(
                      accessMode,
                      course.slug,
                      item,
                      ownedSingleSlugs
                    );

                    return (
                      <Link
                        key={item.id}
                        href={`/courses/${course.slug}/lessons/${item.slug}`}
                        onClick={() => setMobileDrawerOpen(false)}
                        className={cn(
                          "group flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-xs transition-all",
                          isActive
                            ? "border-border-strong bg-primary/14 text-foreground shadow-[inset_0_1px_0_rgba(164,194,255,0.16)]"
                            : "border-transparent text-muted-foreground hover:bg-secondary/65 hover:text-foreground"
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {itemDone ? (
                            <CheckCircle2
                              className="size-4 shrink-0 text-success"
                              strokeWidth={1.75}
                            />
                          ) : isActive || itemAccessible ? (
                            <PlayCircle
                              className={cn(
                                "size-4 shrink-0",
                                isActive
                                  ? "text-primary"
                                  : "text-muted-foreground group-hover:text-primary"
                              )}
                              strokeWidth={1.75}
                            />
                          ) : (
                            <Lock
                              className="size-3.5 shrink-0 text-muted-foreground/70"
                              strokeWidth={1.75}
                            />
                          )}
                          <span className="truncate font-medium">
                            {meta ? `${meta.globalIndex}. ` : ""}
                            {item.title}
                          </span>
                        </div>

                        <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                          {item.duration}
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
  );

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Top Player Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-15 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: Brand + Mobile Drawer Trigger + Breadcrumbs */}
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/courses"
              className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Back to courses"
            >
              <BrandMark showWordmark={false} />
            </Link>

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open course curriculum"
              className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-foreground lg:hidden cursor-pointer"
            >
              <ListVideo className="size-4" strokeWidth={1.75} />
            </button>

            <nav
              aria-label="Breadcrumb"
              className="hidden min-w-0 items-center gap-2 text-xs text-muted-foreground sm:flex"
            >
              <Link
                href="/courses"
                className="transition-colors hover:text-foreground"
              >
                Courses
              </Link>
              <span className="opacity-40">/</span>
              <Link
                href={`/courses/${course.slug}`}
                className="max-w-[200px] truncate transition-colors hover:text-foreground"
              >
                {course.title}
              </Link>
              <span className="opacity-40">/</span>
              <span className="font-medium text-foreground">
                Lesson {currentLessonMeta?.globalIndex ?? 1}
              </span>
            </nav>
          </div>

          {/* Right: Search lessons + Access preview toggle + Theme + Avatar */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="relative hidden md:block md:w-64 lg:w-80">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() =>
                  window.setTimeout(() => setSearchFocused(false), 160)
                }
                placeholder="Search lessons, topics, or keywords..."
                className="h-9 w-full rounded-xl border border-input bg-card/85 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring/40"
              />

              {searchFocused && searchQuery.trim().length > 0 && (
                <div className="absolute inset-x-0 top-11 z-50 overflow-hidden rounded-xl border border-border-strong bg-popover shadow-xl">
                  {searchResults.length === 0 ? (
                    <p className="px-3.5 py-3 text-xs text-muted-foreground">
                      No lessons match &ldquo;{searchQuery}&rdquo;
                    </p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {searchResults.map((res) => (
                        <li key={res.id}>
                          <Link
                            href={`/courses/${course.slug}/lessons/${res.slug}`}
                            onClick={() => setSearchQuery("")}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs transition-colors hover:bg-secondary"
                          >
                            <span className="truncate font-medium text-foreground">
                              {res.globalIndex}. {res.title}
                            </span>
                            <span className="font-mono text-[11px] text-muted-foreground">
                              {res.duration}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {user?.role === "admin" && (
              <select
                aria-label="Simulate access level"
                value={accessMode}
                onChange={(e) =>
                  setAccessMode(e.target.value as DemoAccessMode)
                }
                className="hidden h-9 rounded-xl border border-border bg-card px-2.5 text-xs font-medium text-foreground focus:outline-none sm:block cursor-pointer"
              >
                <option value="visitor" className="bg-popover">
                  Visitor (Locked)
                </option>
                <option value="single" className="bg-popover">
                  Single Course
                </option>
                <option value="monthly" className="bg-popover">
                  Monthly
                </option>
                <option value="lifetime" className="bg-popover">
                  Lifetime
                </option>
                <option value="admin" className="bg-popover">
                  Admin
                </option>
              </select>
            )}

            <ThemeToggle />

            {user ? (
              <UserMenu />
            ) : (
              <Link
                href="/sign-in"
                className={cn(
                  buttonVariants({ variant: "solid", size: "sm" }),
                  "h-8 rounded-xl px-3 text-xs"
                )}
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Curriculum Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[300px] max-w-[85vw] flex-col overflow-y-auto border-r border-border bg-background p-5">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Curriculum
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex size-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
            {renderCurriculumTree()}
          </aside>
        </div>
      )}

      {/* 3-Column Obsidian Lesson Player Layout */}
      <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[285px_minmax(0,1fr)_285px]">
        {/* Left Sidebar — Curriculum */}
        <aside className="hidden border-r border-border bg-card/35 p-5 lg:block lg:max-h-[calc(100vh-3.75rem)] lg:sticky lg:top-[3.75rem] lg:overflow-y-auto">
          {renderCurriculumTree()}
        </aside>

        {/* Center Column — Video Player + Lesson Details + Overview/Resources Tabs */}
        <main className="min-w-0 p-4 sm:p-6 lg:p-8">
          {/* 16:9 ImageKit Signed Video, YouTube Player, Processing Placeholder, or Paywall */}
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border bg-[#030612] shadow-lg">
            {hasAccess && lesson.videoStatus === "processing" ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 p-6 text-center text-sm text-muted-foreground">
                <Loader2 className="size-8 animate-spin text-primary" />
                <p className="font-medium text-foreground">
                  Video is being processed — check back shortly
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  Adaptive streaming renditions are encoding on ImageKit. You
                  can read the written notes and download resources below in the
                  meantime.
                </p>
              </div>
            ) : hasAccess && (lesson.hlsManifestUrl || lesson.signedVideoUrl) ? (
              <HlsVideoPlayer
                key={lesson.id}
                lessonId={lesson.id}
                hlsManifestUrl={lesson.hlsManifestUrl}
                fallbackSignedUrl={lesson.signedVideoUrl}
                poster={course.thumbnail}
                videoRef={videoRef}
                onLoadedMetadata={handleVideoLoadedMetadata}
                onTimeUpdate={handleVideoTimeUpdate}
                onPause={handleVideoPause}
                onEnded={handleVideoEnded}
              />
            ) : hasAccess && lesson.youtubeId ? (
              <iframe
                key={lesson.youtubeId}
                src={`https://www.youtube-nocookie.com/embed/${lesson.youtubeId}?rel=0&modestbranding=1`}
                title={lesson.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
              />
            ) : hasAccess ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground">
                <PlayCircle className="size-8 text-primary opacity-75" />
                <p className="font-medium text-foreground">
                  Video is being prepared
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  This lesson does not have a published video yet. Check the
                  written notes and resources below.
                </p>
              </div>
            ) : (
              <div className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={course.thumbnail}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover opacity-25 blur-sm"
                />
                <div className="relative z-10 flex max-w-md flex-col items-center rounded-2xl border border-border-strong bg-background/90 p-6 backdrop-blur-md">
                  <span className="flex size-12 items-center justify-center rounded-full border border-border-strong bg-secondary text-primary">
                    <Lock className="size-5" strokeWidth={1.75} />
                  </span>
                  <h2 className="mt-4 text-lg font-semibold text-foreground">
                    Unlock this lesson
                  </h2>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    Buy {course.title} for {formatUsd(course.priceCents)}, or
                    unlock the entire catalog with Monthly or Lifetime access.
                  </p>
                  {checkoutError && (
                    <p
                      role="alert"
                      className="mt-3 text-xs font-medium text-destructive"
                    >
                      {checkoutError}
                    </p>
                  )}
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    <CheckoutButton
                      plan="course"
                      courseId={course.id}
                      courseSlug={course.slug}
                      variant="luminous"
                      size="default"
                      onError={setCheckoutError}
                    >
                      Buy Course — {formatUsd(course.priceCents)}
                    </CheckoutButton>
                    <Link
                      href={`/courses/${course.slug}`}
                      className={cn(
                        buttonVariants({ variant: "glass", size: "default" })
                      )}
                    >
                      View Plans
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {saveError && (
            <div
              role="alert"
              className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-destructive/35 bg-destructive/10 px-4 py-2.5 text-xs text-destructive"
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

          {/* Lesson Title, Summary & Primary Action Row */}
          <div className="mt-6">
            <div className="flex flex-wrap items-center gap-2">
              {lesson.isFreePreview && (
                <Badge variant="preview" className="text-[11px]">
                  Free Preview
                </Badge>
              )}
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {lesson.duration}
              </span>
              {isSaving && (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Loader2 className="size-3 animate-spin" />
                  Saving progress...
                </span>
              )}
            </div>

            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-[1.7rem]">
              {lesson.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[0.95rem]">
              {lesson.summary}
            </p>

            {/* Action Buttons: Mark Complete + Prev / Next */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {hasAccess && (
                <Button
                  type="button"
                  variant={isCompleted ? "secondary" : "luminous"}
                  disabled={isSaving}
                  onClick={() =>
                    void toggleLessonComplete(lesson.id, {
                      courseSlug: course.slug,
                      lessonSlug: lesson.slug,
                    })
                  }
                  className={cn(
                    isCompleted && "border-success/35 text-success"
                  )}
                >
                  <Check className="size-4" strokeWidth={2} />
                  {isCompleted ? "Completed" : "Mark complete"}
                </Button>
              )}

              {prevLesson && (
                <Link
                  href={`/courses/${course.slug}/lessons/${prevLesson.slug}`}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "default" })
                  )}
                >
                  <ChevronLeft className="size-4" />
                  Previous
                </Link>
              )}

              {nextLesson && (
                <Link
                  href={`/courses/${course.slug}/lessons/${nextLesson.slug}`}
                  className={cn(
                    buttonVariants({ variant: "glass", size: "default" })
                  )}
                >
                  Next lesson
                  <ChevronRight className="size-4" />
                </Link>
              )}
            </div>
          </div>

          {/* Overview / Resources Tabs */}
          <div className="mt-8 border-b border-border">
            <div role="tablist" className="flex items-center gap-6">
              {(["overview", "resources"] as const).map((tab) => {
                const active = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      "relative pb-3 text-sm font-medium capitalize transition-colors cursor-pointer",
                      active
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab}
                    {tab === "resources" && hasAccess && resources.length > 0 && (
                      <span className="ml-1.5 font-mono text-[11px] text-muted-foreground">
                        ({resources.length})
                      </span>
                    )}
                    {active && (
                      <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab Panel Content */}
          {!hasAccess ? (
            <div className="mt-6 rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2 font-medium text-foreground">
                <Lock className="size-4 text-primary" />
                Lesson notes and resources are locked
              </div>
              <p className="mt-1.5 text-xs leading-relaxed">
                Purchase {course.title} or activate Monthly / Lifetime access to
                view the full written notes, code examples, and downloadable
                files for this lesson.
              </p>
            </div>
          ) : activeTab === "overview" ? (
            <div className="mt-6 space-y-6">
              {whatYouLearn.length > 0 && (
                <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                  <h2 className="text-sm font-semibold text-foreground">
                    What you&apos;ll learn
                  </h2>
                  <ul className="mt-3.5 space-y-2.5 text-sm text-muted-foreground">
                    {whatYouLearn.map((point) => (
                      <li key={point} className="flex items-start gap-2.5">
                        <Check
                          className="mt-0.5 size-4 shrink-0 text-primary"
                          strokeWidth={2}
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {lesson.markdownNotes && (
                <div className="max-w-[72ch] space-y-4">
                  <h2 className="text-base font-semibold text-foreground">
                    Lesson notes
                  </h2>
                  <MarkdownRenderer content={lesson.markdownNotes} />

                  {lesson.codeSnippet && (
                    <div className="overflow-hidden rounded-xl border border-border bg-card">
                      <div className="border-b border-border bg-secondary/40 px-4 py-2 font-mono text-xs text-muted-foreground">
                        {lesson.codeSnippet.filename}
                      </div>
                      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-foreground">
                        <code>{lesson.codeSnippet.code}</code>
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {downloadError && (
                <div
                  role="alert"
                  className="rounded-xl border border-destructive/35 bg-destructive/10 px-4 py-2.5 text-xs font-medium text-destructive"
                >
                  {downloadError}
                </div>
              )}

              {downloadNotice && (
                <div
                  role="status"
                  className="rounded-xl border border-success/30 bg-success/10 px-4 py-2.5 text-xs font-medium text-success"
                >
                  {downloadNotice}
                </div>
              )}

              {resources.length === 0 ? (
                <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
                  No downloadable attachments for this lesson.
                </div>
              ) : (
                <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
                  {resources.map((res) => (
                    <div
                      key={res.id}
                      className="flex items-center justify-between gap-4 px-5 py-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary text-primary">
                          {res.type === "file" ? (
                            res.title.endsWith(".pdf") ? (
                              <FileText className="size-4" strokeWidth={1.75} />
                            ) : (
                              <FileCode2
                                className="size-4"
                                strokeWidth={1.75}
                              />
                            )
                          ) : (
                            <ExternalLink
                              className="size-4"
                              strokeWidth={1.75}
                            />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {res.title}
                          </p>
                          <p className="font-mono text-xs text-muted-foreground">
                            {res.meta}
                          </p>
                        </div>
                      </div>

                      {res.type === "file" ? (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={downloadingId === res.id}
                          onClick={() => void handleDownloadResource(res)}
                        >
                          {downloadingId === res.id ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Download className="size-3.5" />
                          )}
                          {downloadingId === res.id
                            ? "Downloading..."
                            : "Download"}
                        </Button>
                      ) : res.url ? (
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn(
                            buttonVariants({ variant: "secondary", size: "sm" })
                          )}
                        >
                          Open
                          <ExternalLink className="size-3.5" />
                        </a>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>

        {/* Right Column — Your Progress Ring + Up Next Card */}
        <aside className="border-t border-border bg-card/25 p-5 xl:border-l xl:border-t-0 xl:sticky xl:top-[3.75rem] xl:max-h-[calc(100vh-3.75rem)] xl:overflow-y-auto">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-1">
            {/* Your Progress Card */}
            <div className="surface-panel rounded-2xl p-5">
              <h2 className="text-sm font-semibold text-foreground">
                Your progress
              </h2>

              <div className="mt-4 flex items-center gap-4">
                <CircularProgressRing percentage={progressPct} />
                <div>
                  <p className="font-mono text-sm font-semibold tabular-nums text-foreground">
                    {completedCount} of {flatLessons.length} lessons
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {progressPct === 100 ? "Course completed" : "Completed"}
                  </p>
                </div>
              </div>

              <Progress value={progressPct} className="mt-4" />
            </div>

            {/* Up Next Card */}
            {nextLesson ? (
              <div className="surface-panel rounded-2xl p-5">
                <h2 className="text-sm font-semibold text-foreground">
                  Up next
                </h2>
                <Link
                  href={`/courses/${course.slug}/lessons/${nextLesson.slug}`}
                  className="group mt-3.5 flex items-start justify-between gap-3 rounded-xl border border-border bg-background/60 p-3.5 transition-colors hover:border-border-strong hover:bg-card-elevated/70"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
                      {canAccessLessonMock(
                        accessMode,
                        course.slug,
                        nextLesson,
                        ownedSingleSlugs
                      ) ? (
                        <PlayCircle className="size-4" strokeWidth={1.75} />
                      ) : (
                        <Lock
                          className="size-3.5 text-muted-foreground"
                          strokeWidth={1.75}
                        />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                        {nextLesson.globalIndex}. {nextLesson.title}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                        {nextLesson.duration}
                      </p>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {nextLesson.summary}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                </Link>
              </div>
            ) : (
              <div className="surface-panel rounded-2xl p-5">
                <h2 className="text-sm font-semibold text-foreground">
                  End of course
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  You&apos;ve reached the final lesson. Explore another course
                  from your dashboard.
                </p>
                <Link
                  href="/courses"
                  className={cn(
                    buttonVariants({ variant: "secondary", size: "sm" }),
                    "mt-4 w-full"
                  )}
                >
                  Browse all courses
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
