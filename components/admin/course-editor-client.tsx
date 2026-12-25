"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  GripVertical,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type CourseStatus,
  type MockCourse,
  type MockLesson,
} from "@/lib/mock-data";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function CourseEditorClient({
  initialCourse,
}: {
  initialCourse: MockCourse;
}) {
  const [course, setCourse] = React.useState<MockCourse>(initialCourse);
  const [selectedLessonId, setSelectedLessonId] = React.useState<string | null>(
    initialCourse.sections[0]?.lessons[0]?.id ?? null
  );
  const [savedNotice, setSavedNotice] = React.useState<string | null>(null);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const idCounterRef = React.useRef(100);

  const showToast = (msg: string) => {
    setSaveError(null);
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 2200);
  };

  const handleSaveCourse = async () => {
    setSaveError(null);
    if (!UUID_REGEX.test(course.id)) {
      showToast("Changes saved (mock)");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/admin/courses/${course.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: course.title,
          description: course.description,
          status: course.status,
          priceCents: course.priceCents,
          polarProductId: course.polarProductId,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setSaveError(data.error || "Could not save course changes.");
        return;
      }
      showToast("Changes saved");
    } catch {
      setSaveError("Network error while saving course changes.");
    } finally {
      setSaving(false);
    }
  };

  const selectedLesson = course.sections
    .flatMap((s) => s.lessons)
    .find((l) => l.id === selectedLessonId);

  const moveSection = (index: number, delta: -1 | 1) => {
    const next = [...course.sections];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setCourse({ ...course, sections: next });
  };

  const moveLesson = (sectionId: string, index: number, delta: -1 | 1) => {
    setCourse((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) => {
        if (sec.id !== sectionId) return sec;
        const lessons = [...sec.lessons];
        const target = index + delta;
        if (target < 0 || target >= lessons.length) return sec;
        [lessons[index], lessons[target]] = [lessons[target], lessons[index]];
        return { ...sec, lessons };
      }),
    }));
  };

  const updateLesson = (lessonId: string, patch: Partial<MockLesson>) => {
    setCourse((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) => ({
        ...sec,
        lessons: sec.lessons.map((l) =>
          l.id === lessonId ? { ...l, ...patch } : l
        ),
      })),
    }));
  };

  const addSection = () => {
    idCounterRef.current += 1;
    const id = `sec_custom_${idCounterRef.current}`;
    setCourse((prev) => ({
      ...prev,
      sections: [
        ...prev.sections,
        { id, title: `New Section ${prev.sections.length + 1}`, lessons: [] },
      ],
    }));
  };

  const addLesson = (sectionId: string) => {
    idCounterRef.current += 1;
    const seq = idCounterRef.current;
    const id = `lsn_custom_${seq}`;
    const newLesson: MockLesson = {
      id,
      slug: `new-lesson-${seq}`,
      title: "Untitled lesson",
      summary: "Short summary of what students will build in this lesson.",
      duration: "08:00",
      durationSeconds: 480,
      youtubeId: "Sklc_fQBmcs",
      isFreePreview: false,
      videoStatus: "ready",
      whatYouLearn: ["Key takeaway 1"],
      markdownNotes: "Add Markdown lesson notes here.",
      resources: [],
    };
    setCourse((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) =>
        sec.id === sectionId
          ? { ...sec, lessons: [...sec.lessons, newLesson] }
          : sec
      ),
    }));
    setSelectedLessonId(id);
  };

  const deleteLesson = (sectionId: string, lessonId: string) => {
    setCourse((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) =>
        sec.id === sectionId
          ? { ...sec, lessons: sec.lessons.filter((l) => l.id !== lessonId) }
          : sec
      ),
    }));
    if (selectedLessonId === lessonId) setSelectedLessonId(null);
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/courses"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            All courses
          </Link>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-foreground">
            {course.title}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {saveError && (
            <span role="alert" className="text-xs font-medium text-destructive">
              {saveError}
            </span>
          )}
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
              <Check className="size-3.5" />
              {savedNotice}
            </span>
          )}
          <Button
            type="button"
            variant="luminous"
            size="sm"
            disabled={saving}
            onClick={() => void handleSaveCourse()}
          >
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            Save changes
          </Button>
        </div>
      </div>

      {/* Course Metadata & Polar Link */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-base">
            Course details &amp; pricing
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="course-title"
              className="text-xs font-medium text-foreground"
            >
              Title
            </label>
            <input
              id="course-title"
              type="text"
              value={course.title}
              onChange={(e) => setCourse({ ...course, title: e.target.value })}
              className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="course-status"
              className="text-xs font-medium text-foreground"
            >
              Status
            </label>
            <select
              id="course-status"
              value={course.status}
              onChange={(e) =>
                setCourse({ ...course, status: e.target.value as CourseStatus })
              }
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:outline-none"
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="course-price-cents"
              className="text-xs font-medium text-foreground"
            >
              Price (USD cents)
            </label>
            <input
              id="course-price-cents"
              type="number"
              value={course.priceCents}
              onChange={(e) =>
                setCourse({ ...course, priceCents: Number(e.target.value) })
              }
              className="h-10 w-full rounded-xl border border-input bg-background px-3.5 font-mono text-sm text-foreground focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="course-polar-product-id"
              className="text-xs font-medium text-foreground"
            >
              Polar Product ID
            </label>
            <div className="flex gap-2">
              <input
                id="course-polar-product-id"
                type="text"
                value={course.polarProductId}
                onChange={(e) =>
                  setCourse({ ...course, polarProductId: e.target.value })
                }
                placeholder="prod_polar_..."
                className="h-10 flex-1 rounded-xl border border-input bg-background px-3.5 font-mono text-xs text-foreground focus:outline-none"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => showToast("Synced price from Polar ($25)")}
              >
                <RefreshCw className="size-3.5" />
                Sync
              </Button>
            </div>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label
              htmlFor="course-description"
              className="text-xs font-medium text-foreground"
            >
              Description
            </label>
            <textarea
              id="course-description"
              rows={2}
              value={course.description}
              onChange={(e) =>
                setCourse({ ...course, description: e.target.value })
              }
              className="w-full rounded-xl border border-input bg-background p-3 text-sm text-foreground focus:outline-none"
            />
          </div>
        </CardContent>
      </Card>

      {/* Curriculum Tree + Selected Lesson Editor */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.15fr] lg:items-start">
        {/* Left: Sections & Lessons */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Curriculum</CardTitle>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={addSection}
            >
              <Plus className="size-3.5" />
              Section
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {course.sections.map((section, secIdx) => (
              <div
                key={section.id}
                className="rounded-xl border border-border bg-background/60 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <GripVertical className="size-4 text-muted-foreground shrink-0" />
                    <span className="truncate text-xs font-semibold text-foreground">
                      {section.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveSection(secIdx, -1)}
                      className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                      aria-label="Move section up"
                    >
                      <ArrowUp className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(secIdx, 1)}
                      className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                      aria-label="Move section down"
                    >
                      <ArrowDown className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => addLesson(section.id)}
                      className="ml-1 inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-secondary cursor-pointer"
                    >
                      <Plus className="size-3" />
                      Lesson
                    </button>
                  </div>
                </div>

                <div className="mt-2.5 space-y-1.5">
                  {section.lessons.map((lesson, lIdx) => {
                    const active = lesson.id === selectedLessonId;
                    return (
                      <div
                        key={lesson.id}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                          active
                            ? "border-border-strong bg-primary/12 text-foreground"
                            : "border-transparent bg-card/70 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedLessonId(lesson.id)}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                        >
                          <span className="truncate font-medium">
                            {lesson.title}
                          </span>
                          {lesson.isFreePreview && (
                            <Badge
                              variant="preview"
                              className="px-1.5 py-0 text-[10px]"
                            >
                              Free
                            </Badge>
                          )}
                        </button>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveLesson(section.id, lIdx, -1)}
                            className="rounded p-1 hover:bg-secondary cursor-pointer"
                            aria-label="Move lesson up"
                          >
                            <ArrowUp className="size-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveLesson(section.id, lIdx, 1)}
                            className="rounded p-1 hover:bg-secondary cursor-pointer"
                            aria-label="Move lesson down"
                          >
                            <ArrowDown className="size-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteLesson(section.id, lesson.id)}
                            className="rounded p-1 text-destructive/80 hover:bg-secondary cursor-pointer"
                            aria-label="Delete lesson"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Right: Lesson Inspector */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {selectedLesson ? "Edit lesson" : "Select a lesson"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!selectedLesson ? (
              <p className="text-sm text-muted-foreground">
                Pick a lesson on the left to edit its title, video, free-preview
                flag, and Markdown notes.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="lesson-title"
                    className="text-xs font-medium text-foreground"
                  >
                    Lesson title
                  </label>
                  <input
                    id="lesson-title"
                    type="text"
                    value={selectedLesson.title}
                    onChange={(e) =>
                      updateLesson(selectedLesson.id, { title: e.target.value })
                    }
                    className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-3.5 py-2.5">
                  <div>
                    <label
                      htmlFor="lesson-free-preview"
                      className="block text-xs font-medium text-foreground cursor-pointer"
                    >
                      Free preview lesson
                    </label>
                    <p
                      id="lesson-free-preview-desc"
                      className="text-[11px] text-muted-foreground"
                    >
                      Watchable by logged-out visitors before buying
                    </p>
                  </div>
                  <input
                    id="lesson-free-preview"
                    type="checkbox"
                    aria-describedby="lesson-free-preview-desc"
                    checked={selectedLesson.isFreePreview}
                    onChange={(e) =>
                      updateLesson(selectedLesson.id, {
                        isFreePreview: e.target.checked,
                      })
                    }
                    className="size-4 accent-primary cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="lesson-video-source"
                      className="text-xs font-medium text-foreground"
                    >
                      Video source (ImageKit / YouTube demo ID)
                    </label>
                    <Badge variant="success" className="text-[10px]">
                      HLS Ready
                    </Badge>
                  </div>
                  <div className="flex gap-2">
                    <input
                      id="lesson-video-source"
                      type="text"
                      value={selectedLesson.youtubeId}
                      onChange={(e) =>
                        updateLesson(selectedLesson.id, {
                          youtubeId: e.target.value,
                        })
                      }
                      className="h-9 flex-1 rounded-xl border border-input bg-background px-3 font-mono text-xs text-foreground focus:outline-none"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        showToast("Direct ImageKit upload simulated")
                      }
                    >
                      <UploadCloud className="size-3.5" />
                      Upload
                    </Button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="lesson-markdown-notes"
                    className="text-xs font-medium text-foreground"
                  >
                    Markdown notes
                  </label>
                  <textarea
                    id="lesson-markdown-notes"
                    rows={5}
                    value={selectedLesson.markdownNotes}
                    onChange={(e) =>
                      updateLesson(selectedLesson.id, {
                        markdownNotes: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-input bg-background p-3 font-mono text-xs leading-relaxed text-foreground focus:outline-none"
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
