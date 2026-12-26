"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Archive,
  Edit3,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  ImageKitUploader,
  type ImageKitUploadResult,
} from "@/components/admin/imagekit-uploader";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatUsd } from "@/config/site";
import type {
  AdminCourseLevel,
  AdminCourseStatus,
  AdminCourseSummary,
} from "@/lib/admin-courses";
import { cn } from "@/lib/utils";

const STATUS_FILTERS = ["all", "published", "draft", "archived"] as const;
const COURSE_LEVELS: AdminCourseLevel[] = [
  "Beginner",
  "Intermediate",
  "Advanced",
  "All Levels",
];

function AdminCoursesInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const startCreating = searchParams.get("new") === "1";

  const [courses, setCourses] = React.useState<AdminCourseSummary[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [creating, setCreating] = React.useState(startCreating);
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] =
    React.useState<(typeof STATUS_FILTERS)[number]>("all");

  // New Course Form State
  const [newTitle, setNewTitle] = React.useState("");
  const [newSubtitle, setNewSubtitle] = React.useState("");
  const [newDescription, setNewDescription] = React.useState("");
  const [newLevel, setNewLevel] =
    React.useState<AdminCourseLevel>("Intermediate");
  const [newPriceDollars, setNewPriceDollars] = React.useState("25");
  const [newThumbnailPath, setNewThumbnailPath] = React.useState<string | null>(
    null
  );
  const [newThumbnailPreview, setNewThumbnailPreview] = React.useState<
    string | null
  >(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [busyCourseId, setBusyCourseId] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/admin/courses", { cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          courses?: AdminCourseSummary[];
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error || "Could not load courses.");
        }
        return data.courses ?? [];
      })
      .then((list) => {
        if (active) setCourses(list);
      })
      .catch((err) => {
        if (active) {
          setErrorMessage(
            err instanceof Error ? err.message : "Could not load courses."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredCourses = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesStatus =
        statusFilter === "all" || course.status === statusFilter;
      const matchesQuery =
        !q ||
        course.title.toLowerCase().includes(q) ||
        course.slug.toLowerCase().includes(q) ||
        course.subtitle.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [courses, query, statusFilter]);

  const statusCounts = React.useMemo(() => {
    return {
      all: courses.length,
      published: courses.filter((c) => c.status === "published").length,
      draft: courses.filter((c) => c.status === "draft").length,
      archived: courses.filter((c) => c.status === "archived").length,
    };
  }, [courses]);

  const handleCycleStatus = async (course: AdminCourseSummary) => {
    const order: AdminCourseStatus[] = ["published", "draft", "archived"];
    const next = order[(order.indexOf(course.status) + 1) % order.length];
    const previous = courses;

    setErrorMessage(null);
    setBusyCourseId(course.id);
    setCourses((prev) =>
      prev.map((c) => (c.id === course.id ? { ...c, status: next } : c))
    );

    try {
      const res = await fetch(`/api/admin/courses/${course.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setCourses(previous);
        setErrorMessage(data.error || "Could not update course status.");
      }
    } catch {
      setCourses(previous);
      setErrorMessage("Network error while updating course status.");
    } finally {
      setBusyCourseId(null);
    }
  };

  const handleThumbnailUploaded = (result: ImageKitUploadResult) => {
    setNewThumbnailPath(result.filePath);
    setNewThumbnailPreview(result.url);
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed || submitting) return;

    const parsedDollars = Number.parseFloat(newPriceDollars);
    const priceCents = Number.isFinite(parsedDollars)
      ? Math.max(0, Math.round(parsedDollars * 100))
      : 2500;

    setErrorMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmed,
          subtitle: newSubtitle.trim() || undefined,
          description: newDescription.trim() || undefined,
          level: newLevel,
          priceCents,
          thumbnailPath: newThumbnailPath ?? undefined,
          status: "draft",
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        course?: AdminCourseSummary;
        error?: string;
      };

      if (!res.ok || !data.course) {
        setErrorMessage(data.error || "Could not create course.");
        return;
      }

      const created = data.course;
      setCourses((prev) => [created, ...prev]);
      setNewTitle("");
      setNewSubtitle("");
      setNewDescription("");
      setNewPriceDollars("25");
      setNewThumbnailPath(null);
      setNewThumbnailPreview(null);
      setCreating(false);
      router.push(`/admin/courses/${created.id}`);
    } catch {
      setErrorMessage("Network error while creating course.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (course: AdminCourseSummary) => {
    if (course.ordersCount > 0) return;
    const confirmed = window.confirm(
      `Permanently delete "${course.title}" and all of its sections and lessons?`
    );
    if (!confirmed) return;

    const previous = courses;
    setErrorMessage(null);
    setBusyCourseId(course.id);
    setCourses((prev) => prev.filter((c) => c.id !== course.id));

    try {
      const res = await fetch(`/api/admin/courses/${course.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setCourses(previous);
        setErrorMessage(data.error || "Could not delete course.");
      }
    } catch {
      setCourses(previous);
      setErrorMessage("Network error while deleting course.");
    } finally {
      setBusyCourseId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-3xl">
            Courses
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create courses, upload cover art and videos to ImageKit, and control
            storefront publishing.
          </p>
        </div>
        <Button
          type="button"
          variant={creating ? "secondary" : "luminous"}
          onClick={() => setCreating((v) => !v)}
        >
          {creating ? (
            <>
              <X className="size-4" />
              Close form
            </>
          ) : (
            <>
              <Plus className="size-4" />
              New course
            </>
          )}
        </Button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-destructive/35 bg-destructive/10 px-4 py-2.5 text-xs font-medium text-destructive"
        >
          {errorMessage}
        </div>
      )}

      {/* Create Course Form Panel */}
      {creating && (
        <Card className="mt-6 panel-featured">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="text-base">Create a new course</CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <form onSubmit={handleCreateCourse} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5 md:col-span-2">
                  <label
                    htmlFor="new-course-title"
                    className="text-xs font-medium text-foreground"
                  >
                    Course title
                  </label>
                  <input
                    id="new-course-title"
                    type="text"
                    required
                    minLength={2}
                    maxLength={140}
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g., PostgreSQL Indexing & Query Performance"
                    className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring/40"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label
                    htmlFor="new-course-subtitle"
                    className="text-xs font-medium text-foreground"
                  >
                    Subtitle (short card hook)
                  </label>
                  <input
                    id="new-course-subtitle"
                    type="text"
                    maxLength={220}
                    value={newSubtitle}
                    onChange={(e) => setNewSubtitle(e.target.value)}
                    placeholder="EXPLAIN ANALYZE, composite B-Tree indexes, and lock-free migrations."
                    className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring/40"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="new-course-level"
                    className="text-xs font-medium text-foreground"
                  >
                    Level
                  </label>
                  <select
                    id="new-course-level"
                    value={newLevel}
                    onChange={(e) =>
                      setNewLevel(e.target.value as AdminCourseLevel)
                    }
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:border-border-strong focus:outline-none"
                  >
                    {COURSE_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl} className="bg-popover">
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="new-course-price"
                    className="text-xs font-medium text-foreground"
                  >
                    Price (USD)
                  </label>
                  <input
                    id="new-course-price"
                    type="number"
                    min="0"
                    step="1"
                    value={newPriceDollars}
                    onChange={(e) => setNewPriceDollars(e.target.value)}
                    className="h-10 w-full rounded-xl border border-input bg-background px-3.5 font-mono text-sm text-foreground focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring/40"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label
                    htmlFor="new-course-description"
                    className="text-xs font-medium text-foreground"
                  >
                    Description
                  </label>
                  <textarea
                    id="new-course-description"
                    rows={3}
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="Describe what students will build, architecture decisions covered, and key outcomes."
                    className="w-full rounded-xl border border-input bg-background p-3 text-sm text-foreground focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring/40"
                  />
                </div>
              </div>

              {/* Optional Cover Thumbnail Upload via ImageKit */}
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-background/40 p-4 md:grid-cols-[180px_1fr] md:items-center">
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-border bg-muted">
                  <Image
                    src={newThumbnailPreview ?? "/images/course-fullstack.jpg"}
                    alt="Course cover preview"
                    fill
                    sizes="180px"
                    className="object-cover"
                  />
                </div>
                <ImageKitUploader
                  intent="thumbnail"
                  label="Course thumbnail (optional)"
                  helperText="16:9 JPG, PNG, or WebP uploaded directly to ImageKit"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  maxSizeLabel="10 MB"
                  compact
                  onUploaded={handleThumbnailUploaded}
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setCreating(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="luminous"
                  size="default"
                  disabled={submitting}
                >
                  {submitting && <Loader2 className="size-4 animate-spin" />}
                  Create draft &amp; open editor
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Search & Status Filters */}
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-80">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.75}
          />
          <input
            type="search"
            aria-label="Search courses"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title or slug..."
            className="h-10 w-full rounded-xl border border-input bg-card pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-border-strong focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors cursor-pointer",
                statusFilter === status
                  ? "border-border-strong bg-primary/15 text-primary"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              <span>{status}</span>
              <span className="font-mono text-[10px] opacity-80 tabular-nums">
                {statusCounts[status]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Course List */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-card">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-foreground">
              No courses match your filters
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try another search term or create a new draft course above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredCourses.map((course) => {
              const isBusy = busyCourseId === course.id;
              return (
                <div
                  key={course.id}
                  className="flex flex-col gap-4 p-4 transition-colors hover:bg-card-elevated/35 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                      <Image
                        src={course.thumbnailUrl}
                        alt={course.title}
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/admin/courses/${course.id}`}
                          className="truncate text-sm font-semibold text-foreground hover:text-primary transition-colors"
                        >
                          {course.title}
                        </Link>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleCycleStatus(course)}
                          title="Click to cycle Draft / Published / Archived"
                          className="cursor-pointer disabled:opacity-50"
                        >
                          <Badge
                            variant={
                              course.status === "published"
                                ? "success"
                                : course.status === "draft"
                                  ? "warning"
                                  : "secondary"
                            }
                            className="text-[10px] capitalize"
                          >
                            {course.status}
                          </Badge>
                        </button>
                      </div>
                      <p className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
                        {course.sectionCount} sections · {course.lessonCount}{" "}
                        lessons · {formatUsd(course.priceCents)} ·{" "}
                        {course.ordersCount} orders
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/courses/${course.slug}`}
                      className={cn(
                        buttonVariants({ variant: "ghost", size: "icon" })
                      )}
                      title="View sales page"
                    >
                      <ExternalLink className="size-4" />
                    </Link>

                    <Link
                      href={`/admin/courses/${course.id}`}
                      className={cn(
                        buttonVariants({ variant: "secondary", size: "sm" })
                      )}
                    >
                      <Edit3 className="size-3.5" />
                      Edit
                    </Link>

                    {course.ordersCount > 0 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={isBusy}
                        onClick={() => void handleCycleStatus(course)}
                        title="Courses with orders cannot be hard-deleted — click to archive"
                      >
                        <Archive className="size-4 text-muted-foreground" />
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={isBusy}
                        onClick={() => void handleDelete(course)}
                        title="Delete course"
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminCoursesPage() {
  return (
    <AdminShell>
      <React.Suspense
        fallback={
          <div className="flex items-center justify-center py-24">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        }
      >
        <AdminCoursesInner />
      </React.Suspense>
    </AdminShell>
  );
}
