"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Archive,
  Edit3,
  ExternalLink,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatUsd } from "@/config/site";
import {
  type CourseStatus,
  getAllLessonsForCourse,
  PUBLIC_COURSES,
  type PublicCourse,
} from "@/lib/catalog-public";
import { cn } from "@/lib/utils";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function AdminCoursesPage() {
  const [courses, setCourses] = React.useState<PublicCourse[]>(PUBLIC_COURSES);
  const [creating, setCreating] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/admin/courses", { cache: "no-store" })
      .then((res) =>
        res.ok
          ? (res.json() as Promise<{ courses?: PublicCourse[] }>)
          : null
      )
      .then((data) => {
        if (active && Array.isArray(data?.courses)) {
          setCourses(data.courses);
        }
      })
      .catch(() => {
        // Keep default catalog list on transient load error
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCycleStatus = async (course: PublicCourse) => {
    const order: CourseStatus[] = ["published", "draft", "archived"];
    const next = order[(order.indexOf(course.status) + 1) % order.length];
    const previous = courses;

    setErrorMessage(null);
    setCourses((prev) =>
      prev.map((c) => (c.id === course.id ? { ...c, status: next } : c))
    );

    if (UUID_REGEX.test(course.id)) {
      try {
        const res = await fetch(`/api/admin/courses/${course.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: next }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          setCourses(previous);
          setErrorMessage(data.error || "Could not update course status.");
        }
      } catch {
        setCourses(previous);
        setErrorMessage("Network error while updating course status.");
      }
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed || submitting) return;

    setErrorMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        course?: PublicCourse;
        error?: string;
      };

      if (!res.ok || !data.course) {
        setErrorMessage(data.error || "Could not create draft course.");
        return;
      }

      const created = data.course;
      setCourses((prev) => [created, ...prev]);
      setNewTitle("");
      setCreating(false);
    } catch {
      setErrorMessage("Network error while creating draft course.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (course: PublicCourse) => {
    if (course.ordersCount > 0) return;
    const previous = courses;
    setErrorMessage(null);
    setCourses((prev) => prev.filter((c) => c.id !== course.id));

    if (UUID_REGEX.test(course.id)) {
      try {
        const res = await fetch(`/api/admin/courses/${course.id}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          setCourses(previous);
          setErrorMessage(data.error || "Could not delete draft course.");
        }
      } catch {
        setCourses(previous);
        setErrorMessage("Network error while deleting draft course.");
      }
    }
  };

  return (
    <AdminShell>
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
              Courses
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage curriculum, draft visibility, and Polar product links.
            </p>
          </div>
          <Button
            type="button"
            variant="luminous"
            onClick={() => setCreating((v) => !v)}
          >
            <Plus className="size-4" />
            New course
          </Button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-destructive/35 bg-destructive/10 px-4 py-2.5 text-xs font-medium text-destructive"
          >
            {errorMessage}
          </div>
        )}

        {creating && (
          <form
            onSubmit={handleCreateCourse}
            className="mt-6 flex flex-col gap-3 rounded-2xl border border-border-strong bg-card p-5 sm:flex-row sm:items-center"
          >
            <input
              type="text"
              required
              aria-label="New course title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Course title (e.g., Postgres Performance Tuning)"
              className="h-10 flex-1 rounded-xl border border-input bg-background px-3.5 text-sm text-foreground focus:border-border-strong focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <Button
                type="submit"
                variant="default"
                size="sm"
                disabled={submitting}
              >
                {submitting && <Loader2 className="size-3.5 animate-spin" />}
                Create draft
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCreating(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card">
          <div className="divide-y divide-border">
            {courses.map((course) => {
              const lessonCount = getAllLessonsForCourse(course).length;
              return (
                <div
                  key={course.id}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-border bg-[#050918]">
                      <Image
                        src={course.thumbnail}
                        alt={course.title}
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {course.title}
                        </p>
                        <button
                          type="button"
                          onClick={() => void handleCycleStatus(course)}
                          title="Click to cycle Draft / Published / Archived"
                          className="cursor-pointer"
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
                        {lessonCount} lessons · {formatUsd(course.priceCents)} ·{" "}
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
                        onClick={() => void handleDelete(course)}
                        title="Delete draft course"
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
