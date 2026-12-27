"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  FileCode2,
  FileText,
  Film,
  Link2,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  ImageKitUploader,
  type ImageKitUploadResult,
} from "@/components/admin/imagekit-uploader";
import { SortableCurriculumTree } from "@/components/admin/sortable-curriculum-tree";
import { HlsVideoPlayer } from "@/components/platform/hls-video-player";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownRenderer } from "@/components/ui/markdown-renderer";
import { formatUsd } from "@/config/site";
import type {
  AdminCourseDetail,
  AdminCourseLevel,
  AdminCourseStatus,
  AdminLessonDetail,
  AdminResourceDetail,
  AdminSectionDetail,
} from "@/lib/admin-courses";
import { cn } from "@/lib/utils";

const COURSE_LEVELS: AdminCourseLevel[] = [
  "Beginner",
  "Intermediate",
  "Advanced",
  "All Levels",
];

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "File";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Safe GitHub Flavored Markdown preview using react-markdown + remark-gfm + rehype-sanitize. */
function MarkdownPreview({ content }: { content: string }) {
  if (!content.trim()) {
    return (
      <p className="text-xs italic text-muted-foreground">
        No Markdown notes yet. Switch to Write to add lesson notes, tables, or
        fenced code blocks.
      </p>
    );
  }

  return <MarkdownRenderer content={content} />;
}

export function CourseEditorClient({
  initialCourse,
}: {
  initialCourse: AdminCourseDetail;
}) {
  const [course, setCourse] = React.useState<AdminCourseDetail>(initialCourse);
  const [selectedLessonId, setSelectedLessonId] = React.useState<string | null>(
    initialCourse.sections[0]?.lessons[0]?.id ?? null
  );

  // Save & feedback states
  const [savingCourse, setSavingCourse] = React.useState(false);
  const [syncingPolar, setSyncingPolar] = React.useState(false);
  const [savingLesson, setSavingLesson] = React.useState(false);
  const [busyCurriculum, setBusyCurriculum] = React.useState(false);
  const [courseNotice, setCourseNotice] = React.useState<string | null>(null);
  const [courseError, setCourseError] = React.useState<string | null>(null);
  const [lessonNotice, setLessonNotice] = React.useState<string | null>(null);
  const [lessonError, setLessonError] = React.useState<string | null>(null);

  // Inline section rename state
  const [editingSectionId, setEditingSectionId] = React.useState<string | null>(
    null
  );
  const [sectionTitleDraft, setSectionTitleDraft] = React.useState("");

  // Lesson inspector UI states
  const [markdownTab, setMarkdownTab] = React.useState<"write" | "preview">(
    "write"
  );
  const [signedPreviewUrl, setSignedPreviewUrl] = React.useState<string | null>(
    null
  );
  const [loadingPreview, setLoadingPreview] = React.useState(false);

  // Add external link state
  const [linkTitle, setLinkTitle] = React.useState("");
  const [linkUrl, setLinkUrl] = React.useState("");
  const [addingLink, setAddingLink] = React.useState(false);

  const selectedLesson = React.useMemo(
    () =>
      course.sections
        .flatMap((s) => s.lessons)
        .find((l) => l.id === selectedLessonId) ?? null,
    [course.sections, selectedLessonId]
  );

  const selectLesson = React.useCallback((lessonId: string | null) => {
    setSelectedLessonId(lessonId);
    setSignedPreviewUrl(null);
    setLessonError(null);
    setLessonNotice(null);
  }, []);

  const flashCourseNotice = (msg: string) => {
    setCourseError(null);
    setCourseNotice(msg);
    window.setTimeout(() => setCourseNotice(null), 2600);
  };

  const flashLessonNotice = (msg: string) => {
    setLessonError(null);
    setLessonNotice(msg);
    window.setTimeout(() => setLessonNotice(null), 2600);
  };

  const patchLessonInState = (
    lessonId: string,
    patch: Partial<AdminLessonDetail>
  ) => {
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

  // =========================================================================
  // COURSE METADATA & MEDIA PERSISTENCE
  // =========================================================================

  const persistCoursePatch = async (
    payload: Record<string, unknown>,
    successLabel = "Course saved"
  ) => {
    setCourseError(null);
    setSavingCourse(true);
    try {
      const res = await fetch(`/api/admin/courses/${course.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        course?: AdminCourseDetail;
        error?: string;
      };
      if (!res.ok || !data.course) {
        setCourseError(data.error || "Could not save course changes.");
        return false;
      }
      setCourse(data.course);
      flashCourseNotice(successLabel);
      return true;
    } catch {
      setCourseError("Network error while saving course.");
      return false;
    } finally {
      setSavingCourse(false);
    }
  };

  const handleSaveCourse = async () => {
    await persistCoursePatch({
      title: course.title,
      slug: course.slug,
      subtitle: course.subtitle,
      description: course.description,
      level: course.level,
      status: course.status,
      priceCents: course.priceCents,
      polarProductId: course.polarProductId,
    });
  };

  const handleThumbnailUploaded = async (result: ImageKitUploadResult) => {
    await persistCoursePatch(
      { thumbnailPath: result.filePath },
      "Course thumbnail updated"
    );
  };

  const handleTrailerUploaded = async (result: ImageKitUploadResult) => {
    await persistCoursePatch(
      {
        previewVideoPath: result.filePath,
        previewVideoStatus: "ready",
      },
      "Course trailer uploaded"
    );
  };

  const handleClearTrailer = async () => {
    await persistCoursePatch(
      { previewVideoPath: null, previewVideoStatus: "none" },
      "Trailer removed"
    );
  };

  // =========================================================================
  // CURRICULUM SECTIONS & LESSONS CRUD + REORDER
  // =========================================================================

  const handleAddSection = async () => {
    setCourseError(null);
    setBusyCurriculum(true);
    try {
      const res = await fetch(`/api/admin/courses/${course.id}/sections`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `Section ${course.sections.length + 1}`,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        section?: AdminSectionDetail;
        error?: string;
      };
      if (!res.ok || !data.section) {
        setCourseError(data.error || "Could not create section.");
        return;
      }
      const created = data.section;
      setCourse((prev) => ({
        ...prev,
        sections: [...prev.sections, created],
      }));
      setEditingSectionId(created.id);
      setSectionTitleDraft(created.title);
    } catch {
      setCourseError("Network error while adding section.");
    } finally {
      setBusyCurriculum(false);
    }
  };

  const handleSaveSectionTitle = async (sectionId: string) => {
    const trimmed = sectionTitleDraft.trim();
    setEditingSectionId(null);
    if (!trimmed) return;

    const previous = course.sections;
    setCourse((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === sectionId ? { ...s, title: trimmed } : s
      ),
    }));

    try {
      const res = await fetch(
        `/api/admin/courses/${course.id}/sections/${sectionId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: trimmed }),
        }
      );
      if (!res.ok) {
        setCourse((prev) => ({ ...prev, sections: previous }));
        setCourseError("Could not rename section.");
      }
    } catch {
      setCourse((prev) => ({ ...prev, sections: previous }));
      setCourseError("Network error while renaming section.");
    }
  };

  const handleDeleteSection = async (section: AdminSectionDetail) => {
    if (section.lessons.length > 0) {
      const ok = window.confirm(
        `Delete section "${section.title}" and its ${section.lessons.length} lesson(s)?`
      );
      if (!ok) return;
    }

    const previous = course.sections;
    setCourse((prev) => ({
      ...prev,
      sections: prev.sections.filter((s) => s.id !== section.id),
    }));
    if (section.lessons.some((l) => l.id === selectedLessonId)) {
      selectLesson(null);
    }

    try {
      const res = await fetch(
        `/api/admin/courses/${course.id}/sections/${section.id}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        setCourse((prev) => ({ ...prev, sections: previous }));
        setCourseError("Could not delete section.");
      }
    } catch {
      setCourse((prev) => ({ ...prev, sections: previous }));
      setCourseError("Network error while deleting section.");
    }
  };

  const handleMoveSection = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= course.sections.length) return;

    const next = [...course.sections];
    [next[index], next[target]] = [next[target], next[index]];
    await handleReorderSections(next.map((s) => s.id));
  };

  const handleReorderSections = async (sectionIds: string[]) => {
    const previous = course.sections;
    const byId = new Map(previous.map((s) => [s.id, s]));
    const next = sectionIds
      .map((id) => byId.get(id))
      .filter((s): s is AdminSectionDetail => Boolean(s));
    if (next.length !== previous.length) return;

    setCourse((prev) => ({ ...prev, sections: next }));

    try {
      const res = await fetch(`/api/admin/courses/${course.id}/reorder`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sectionIds }),
      });
      if (!res.ok) {
        setCourse((prev) => ({ ...prev, sections: previous }));
        setCourseError("Could not save section order.");
      }
    } catch {
      setCourse((prev) => ({ ...prev, sections: previous }));
      setCourseError("Network error while reordering sections.");
    }
  };

  const handleReorderLessons = async (
    sectionId: string,
    lessonIds: string[]
  ) => {
    const previous = course.sections;
    const targetSection = previous.find((s) => s.id === sectionId);
    if (!targetSection) return;

    const byId = new Map(targetSection.lessons.map((l) => [l.id, l]));
    const reordered = lessonIds
      .map((id) => byId.get(id))
      .filter((l): l is AdminLessonDetail => Boolean(l));
    if (reordered.length !== targetSection.lessons.length) return;

    setCourse((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) =>
        sec.id === sectionId ? { ...sec, lessons: reordered } : sec
      ),
    }));

    try {
      const res = await fetch(`/api/admin/courses/${course.id}/reorder`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sectionId, lessonIds }),
      });
      if (!res.ok) {
        setCourse((prev) => ({ ...prev, sections: previous }));
        setCourseError("Could not save lesson order.");
      }
    } catch {
      setCourse((prev) => ({ ...prev, sections: previous }));
      setCourseError("Network error while reordering lessons.");
    }
  };

  const handleSyncPriceFromPolar = async () => {
    const polarProductId = course.polarProductId.trim();
    if (!polarProductId) {
      setCourseError("Enter a Polar Product ID first.");
      return;
    }

    setCourseError(null);
    setSyncingPolar(true);
    try {
      const res = await fetch("/api/admin/polar/sync-product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: course.id,
          polarProductId,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        priceCents?: number;
        productName?: string;
        error?: string;
      };
      if (!res.ok || typeof data.priceCents !== "number") {
        setCourseError(data.error || "Could not sync price from Polar.");
        return;
      }
      setCourse((prev) => ({ ...prev, priceCents: data.priceCents! }));
      flashCourseNotice(
        `Synced ${formatUsd(data.priceCents)} from Polar${data.productName ? ` (${data.productName})` : ""}`
      );
    } catch {
      setCourseError("Network error while syncing price from Polar.");
    } finally {
      setSyncingPolar(false);
    }
  };

  const handleAddLesson = async (sectionId: string) => {
    setCourseError(null);
    setBusyCurriculum(true);
    try {
      const res = await fetch(`/api/admin/courses/${course.id}/lessons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sectionId, title: "Untitled lesson" }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        lesson?: AdminLessonDetail;
        error?: string;
      };
      if (!res.ok || !data.lesson) {
        setCourseError(data.error || "Could not create lesson.");
        return;
      }
      const created = data.lesson;
      setCourse((prev) => ({
        ...prev,
        sections: prev.sections.map((sec) =>
          sec.id === sectionId
            ? { ...sec, lessons: [...sec.lessons, created] }
            : sec
        ),
      }));
      selectLesson(created.id);
    } catch {
      setCourseError("Network error while creating lesson.");
    } finally {
      setBusyCurriculum(false);
    }
  };

  const handleMoveLesson = async (
    sectionId: string,
    index: number,
    delta: -1 | 1
  ) => {
    const section = course.sections.find((s) => s.id === sectionId);
    if (!section) return;
    const target = index + delta;
    if (target < 0 || target >= section.lessons.length) return;

    const previous = course.sections;
    const reordered = [...section.lessons];
    [reordered[index], reordered[target]] = [
      reordered[target],
      reordered[index],
    ];

    setCourse((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) =>
        sec.id === sectionId ? { ...sec, lessons: reordered } : sec
      ),
    }));

    try {
      const res = await fetch(`/api/admin/courses/${course.id}/reorder`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sectionId,
          lessonIds: reordered.map((l) => l.id),
        }),
      });
      if (!res.ok) {
        setCourse((prev) => ({ ...prev, sections: previous }));
        setCourseError("Could not save lesson order.");
      }
    } catch {
      setCourse((prev) => ({ ...prev, sections: previous }));
      setCourseError("Network error while reordering lessons.");
    }
  };

  const handleDeleteLesson = async (
    sectionId: string,
    lesson: AdminLessonDetail
  ) => {
    const ok = window.confirm(`Delete lesson "${lesson.title}"?`);
    if (!ok) return;

    const previous = course.sections;
    setCourse((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) =>
        sec.id === sectionId
          ? { ...sec, lessons: sec.lessons.filter((l) => l.id !== lesson.id) }
          : sec
      ),
    }));
    if (selectedLessonId === lesson.id) selectLesson(null);

    try {
      const res = await fetch(
        `/api/admin/courses/${course.id}/lessons/${lesson.id}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        setCourse((prev) => ({ ...prev, sections: previous }));
        setCourseError("Could not delete lesson.");
      }
    } catch {
      setCourse((prev) => ({ ...prev, sections: previous }));
      setCourseError("Network error while deleting lesson.");
    }
  };

  // =========================================================================
  // LESSON INSPECTOR PERSISTENCE, VIDEO UPLOAD & RESOURCES
  // =========================================================================

  const persistLessonPatch = async (
    lessonId: string,
    payload: Record<string, unknown>,
    successLabel = "Lesson saved"
  ) => {
    setLessonError(null);
    setSavingLesson(true);
    try {
      const res = await fetch(
        `/api/admin/courses/${course.id}/lessons/${lessonId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        lesson?: Omit<AdminLessonDetail, "resources">;
        error?: string;
      };
      if (!res.ok || !data.lesson) {
        setLessonError(data.error || "Could not save lesson.");
        return false;
      }
      patchLessonInState(lessonId, data.lesson);
      flashLessonNotice(successLabel);
      return true;
    } catch {
      setLessonError("Network error while saving lesson.");
      return false;
    } finally {
      setSavingLesson(false);
    }
  };

  const handleSaveSelectedLesson = async () => {
    if (!selectedLesson) return;
    await persistLessonPatch(selectedLesson.id, {
      title: selectedLesson.title,
      slug: selectedLesson.slug,
      summary: selectedLesson.summary,
      markdownContent: selectedLesson.markdownContent,
      videoDurationSeconds: selectedLesson.videoDurationSeconds,
      isFreePreview: selectedLesson.isFreePreview,
    });
  };

  const handleLessonVideoUploaded = async (result: ImageKitUploadResult) => {
    if (!selectedLesson) return;
    setSignedPreviewUrl(null);
    await persistLessonPatch(
      selectedLesson.id,
      {
        videoPath: result.filePath,
        videoStatus: "ready",
        ...(typeof result.durationSeconds === "number" &&
        result.durationSeconds > 0
          ? { videoDurationSeconds: result.durationSeconds }
          : {}),
      },
      "Private lesson video uploaded"
    );
  };

  const handlePreviewSignedVideo = async () => {
    if (!selectedLesson) return;
    setLessonError(null);
    setLoadingPreview(true);
    try {
      const res = await fetch("/api/media/sign-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: selectedLesson.id }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        signedUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.signedUrl) {
        setLessonError(data.error || "Could not sign preview video URL.");
        return;
      }
      setSignedPreviewUrl(data.signedUrl);
    } catch {
      setLessonError("Network error while signing preview video.");
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleClearLessonVideo = async () => {
    if (!selectedLesson) return;
    setSignedPreviewUrl(null);
    await persistLessonPatch(
      selectedLesson.id,
      { videoPath: null, videoStatus: "none", videoDurationSeconds: 0 },
      "Lesson video cleared"
    );
  };

  const handleAttachmentUploaded = async (result: ImageKitUploadResult) => {
    if (!selectedLesson) return;
    setLessonError(null);
    try {
      const res = await fetch(
        `/api/admin/courses/${course.id}/lessons/${selectedLesson.id}/resources`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "file",
            title: result.name,
            filePath: result.filePath,
            fileSizeBytes: result.size,
            mimeType: result.mimeType,
          }),
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        resource?: AdminResourceDetail;
        error?: string;
      };
      if (!res.ok || !data.resource) {
        setLessonError(data.error || "Could not attach uploaded file.");
        return;
      }
      patchLessonInState(selectedLesson.id, {
        resources: [...selectedLesson.resources, data.resource],
      });
      flashLessonNotice("Attachment added");
    } catch {
      setLessonError("Network error while saving attachment.");
    }
  };

  const handleAddExternalLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLesson || !linkTitle.trim() || !linkUrl.trim()) return;
    setLessonError(null);
    setAddingLink(true);
    try {
      const res = await fetch(
        `/api/admin/courses/${course.id}/lessons/${selectedLesson.id}/resources`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "link",
            title: linkTitle.trim(),
            externalUrl: linkUrl.trim(),
          }),
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        resource?: AdminResourceDetail;
        error?: string;
      };
      if (!res.ok || !data.resource) {
        setLessonError(data.error || "Could not add external link.");
        return;
      }
      patchLessonInState(selectedLesson.id, {
        resources: [...selectedLesson.resources, data.resource],
      });
      setLinkTitle("");
      setLinkUrl("");
      flashLessonNotice("Link added");
    } catch {
      setLessonError("Network error while adding link.");
    } finally {
      setAddingLink(false);
    }
  };

  const handleDeleteResource = async (resourceId: string) => {
    if (!selectedLesson) return;
    const previous = selectedLesson.resources;
    patchLessonInState(selectedLesson.id, {
      resources: previous.filter((r) => r.id !== resourceId),
    });

    try {
      const res = await fetch(
        `/api/admin/courses/${course.id}/lessons/${selectedLesson.id}/resources/${resourceId}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        patchLessonInState(selectedLesson.id, { resources: previous });
        setLessonError("Could not remove resource.");
      }
    } catch {
      patchLessonInState(selectedLesson.id, { resources: previous });
      setLessonError("Network error while removing resource.");
    }
  };

  const isSelectedImageKitVideo = Boolean(
    selectedLesson?.videoPath && !selectedLesson.videoPath.startsWith("youtube:")
  );
  const selectedHlsManifestUrl = React.useMemo(() => {
    const endpoint = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT?.trim().replace(
      /\/+$/,
      ""
    );
    const path = selectedLesson?.videoPath?.trim();
    if (!endpoint || !path || path.startsWith("youtube:")) return undefined;
    const normalized = path.startsWith("/") ? path : `/${path}`;
    return `${endpoint}${normalized}/ik-master.m3u8?tr=sr-360_480_720_1080`;
  }, [selectedLesson?.videoPath]);
  const selectedYoutubeId =
    selectedLesson?.videoPath?.startsWith("youtube:")
      ? selectedLesson.videoPath.slice("youtube:".length)
      : null;

  const trailerYoutubeId = course.previewVideoPath?.startsWith("youtube:")
    ? course.previewVideoPath.slice("youtube:".length)
    : null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <Link
            href="/admin/courses"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            All courses
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <h1 className="truncate text-2xl font-semibold tracking-[-0.03em] text-foreground">
              {course.title}
            </h1>
            <Badge
              variant={
                course.status === "published"
                  ? "success"
                  : course.status === "draft"
                    ? "warning"
                    : "secondary"
              }
              className="text-[11px] capitalize"
            >
              {course.status}
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {courseError && (
            <span role="alert" className="text-xs font-medium text-destructive">
              {courseError}
            </span>
          )}
          {courseNotice && (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-success"
            >
              <Check className="size-3.5" />
              {courseNotice}
            </span>
          )}
          <Link
            href={`/courses/${course.slug}`}
            className={cn(
              buttonVariants({ variant: "secondary", size: "sm" })
            )}
          >
            <ExternalLink className="size-3.5" />
            View page
          </Link>
          <Button
            type="button"
            variant="luminous"
            size="sm"
            disabled={savingCourse}
            onClick={() => void handleSaveCourse()}
          >
            {savingCourse ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            Save course
          </Button>
        </div>
      </div>

      {/* Course Details, Pricing & ImageKit Media */}
      <Card>
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="text-base">
            Course details, pricing &amp; media
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 pt-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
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
                onChange={(e) =>
                  setCourse({ ...course, title: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring/40"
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
                  setCourse({
                    ...course,
                    status: e.target.value as AdminCourseStatus,
                  })
                }
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:border-border-strong focus:outline-none"
              >
                <option value="draft" className="bg-popover">
                  Draft
                </option>
                <option value="published" className="bg-popover">
                  Published
                </option>
                <option value="archived" className="bg-popover">
                  Archived
                </option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="course-slug"
                className="text-xs font-medium text-foreground"
              >
                URL slug
              </label>
              <input
                id="course-slug"
                type="text"
                value={course.slug}
                onChange={(e) => setCourse({ ...course, slug: e.target.value })}
                className="h-10 w-full rounded-xl border border-input bg-background px-3.5 font-mono text-xs text-foreground focus:border-border-strong focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="course-level"
                className="text-xs font-medium text-foreground"
              >
                Level
              </label>
              <select
                id="course-level"
                value={course.level}
                onChange={(e) =>
                  setCourse({
                    ...course,
                    level: e.target.value as AdminCourseLevel,
                  })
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
              <div className="flex items-center justify-between">
                <label
                  htmlFor="course-price-cents"
                  className="text-xs font-medium text-foreground"
                >
                  Price (USD cents)
                </label>
                <span className="font-mono text-xs font-medium tabular-nums text-primary">
                  {formatUsd(course.priceCents)}
                </span>
              </div>
              <input
                id="course-price-cents"
                type="number"
                min={0}
                value={course.priceCents}
                onChange={(e) =>
                  setCourse({
                    ...course,
                    priceCents: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="h-10 w-full rounded-xl border border-input bg-background px-3.5 font-mono text-sm text-foreground focus:border-border-strong focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="course-subtitle"
                className="text-xs font-medium text-foreground"
              >
                Subtitle
              </label>
              <input
                id="course-subtitle"
                type="text"
                value={course.subtitle}
                onChange={(e) =>
                  setCourse({ ...course, subtitle: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground focus:border-border-strong focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="course-polar-product-id"
                  className="text-xs font-medium text-foreground"
                >
                  Polar Product ID
                </label>
                <button
                  type="button"
                  disabled={syncingPolar || !course.polarProductId.trim()}
                  onClick={() => void handleSyncPriceFromPolar()}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline disabled:opacity-45 cursor-pointer"
                >
                  {syncingPolar ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <RefreshCw className="size-3" />
                  )}
                  Sync price from Polar
                </button>
              </div>
              <input
                id="course-polar-product-id"
                type="text"
                value={course.polarProductId}
                onChange={(e) =>
                  setCourse({ ...course, polarProductId: e.target.value })
                }
                placeholder="prod_polar_..."
                className="h-10 w-full rounded-xl border border-input bg-background px-3.5 font-mono text-xs text-foreground focus:border-border-strong focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
              <label
                htmlFor="course-description"
                className="text-xs font-medium text-foreground"
              >
                Description
              </label>
              <textarea
                id="course-description"
                rows={3}
                value={course.description}
                onChange={(e) =>
                  setCourse({ ...course, description: e.target.value })
                }
                className="w-full rounded-xl border border-input bg-background p-3 text-sm text-foreground focus:border-border-strong focus:outline-none"
              />
            </div>
          </div>

          {/* ImageKit Media Uploaders: Cover Thumbnail & Preview Trailer */}
          <div className="grid grid-cols-1 gap-5 border-t border-border pt-5 lg:grid-cols-2">
            {/* Cover Thumbnail */}
            <div className="space-y-3 rounded-xl border border-border bg-background/40 p-4">
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-border bg-muted">
                <Image
                  src={course.thumbnailUrl}
                  alt={course.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 480px"
                  className="object-cover"
                />
              </div>
              <ImageKitUploader
                intent="thumbnail"
                label="Course cover image (ImageKit Public)"
                helperText="Uploads to /public/thumbnails · JPG, PNG, WebP, AVIF"
                accept="image/jpeg,image/png,image/webp,image/avif"
                maxSizeLabel="10 MB"
                compact
                onUploaded={handleThumbnailUploaded}
              />
            </div>

            {/* Preview Trailer Video */}
            <div className="space-y-3 rounded-xl border border-border bg-background/40 p-4">
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-border bg-black">
                {course.previewVideoUrl ? (
                  <video
                    key={course.previewVideoUrl}
                    src={course.previewVideoUrl}
                    controls
                    playsInline
                    className="h-full w-full object-contain"
                  />
                ) : trailerYoutubeId ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${trailerYoutubeId}?rel=0&modestbranding=1`}
                    title={`${course.title} trailer`}
                    className="h-full w-full"
                    allowFullScreen
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                    <Film className="size-6 opacity-60" />
                    <span>No preview trailer uploaded yet</span>
                  </div>
                )}
              </div>

              <ImageKitUploader
                intent="trailer"
                label="Course preview trailer (ImageKit Public)"
                helperText="Uploads to /public/trailers · MP4, WebM, MOV"
                accept="video/mp4,video/webm,video/quicktime"
                maxSizeLabel="500 MB"
                compact
                onUploaded={handleTrailerUploaded}
              />

              {course.previewVideoPath && (
                <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span className="truncate font-mono">
                    {course.previewVideoPath}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleClearTrailer()}
                    className="shrink-0 font-medium text-destructive hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Two-Pane Curriculum Tree + Selected Lesson Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr] lg:items-start">
        {/* Left: Sections & Lessons */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
            <div>
              <CardTitle className="text-base">Curriculum</CardTitle>
              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                {course.sections.length} sections ·{" "}
                {course.sections.reduce((acc, s) => acc + s.lessons.length, 0)}{" "}
                lessons
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={busyCurriculum}
              onClick={() => void handleAddSection()}
            >
              <Plus className="size-3.5" />
              Section
            </Button>
          </CardHeader>

          <CardContent className="space-y-4 pt-4">
            {course.sections.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                No sections yet. Click <strong>+ Section</strong> to start
                building your curriculum.
              </div>
            ) : (
              <SortableCurriculumTree
                sections={course.sections}
                selectedLessonId={selectedLessonId}
                editingSectionId={editingSectionId}
                sectionTitleDraft={sectionTitleDraft}
                busyCurriculum={busyCurriculum}
                onStartEditSection={(section) => {
                  setEditingSectionId(section.id);
                  setSectionTitleDraft(section.title);
                }}
                onChangeSectionDraft={setSectionTitleDraft}
                onSaveSectionTitle={(id) => void handleSaveSectionTitle(id)}
                onCancelEditSection={() => setEditingSectionId(null)}
                onMoveSection={(idx, delta) => void handleMoveSection(idx, delta)}
                onReorderSections={(ids) => void handleReorderSections(ids)}
                onDeleteSection={(sec) => void handleDeleteSection(sec)}
                onSelectLesson={selectLesson}
                onMoveLesson={(secId, idx, delta) =>
                  void handleMoveLesson(secId, idx, delta)
                }
                onReorderLessons={(secId, ids) =>
                  void handleReorderLessons(secId, ids)
                }
                onDeleteLesson={(secId, lsn) =>
                  void handleDeleteLesson(secId, lsn)
                }
                onAddLesson={(secId) => void handleAddLesson(secId)}
              />
            )}
          </CardContent>
        </Card>

        {/* Right: Selected Lesson Inspector */}
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <CardTitle className="text-base">
              {selectedLesson ? "Lesson studio" : "Select a lesson"}
            </CardTitle>

            {selectedLesson && (
              <div className="flex items-center gap-2.5">
                {lessonError && (
                  <span
                    role="alert"
                    className="text-xs font-medium text-destructive"
                  >
                    {lessonError}
                  </span>
                )}
                {lessonNotice && (
                  <span
                    role="status"
                    className="inline-flex items-center gap-1 text-xs font-medium text-success"
                  >
                    <Check className="size-3.5" />
                    {lessonNotice}
                  </span>
                )}
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  disabled={savingLesson}
                  onClick={() => void handleSaveSelectedLesson()}
                >
                  {savingLesson ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Save className="size-3.5" />
                  )}
                  Save lesson
                </Button>
              </div>
            )}
          </CardHeader>

          <CardContent className="pt-5">
            {!selectedLesson ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Select a lesson on the left (or click{" "}
                <strong>+ Add lesson</strong>) to upload its ImageKit video,
                write Markdown notes, and attach downloadable files.
              </p>
            ) : (
              <div className="space-y-6">
                {/* Basic Lesson Fields */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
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
                        patchLessonInState(selectedLesson.id, {
                          title: e.target.value,
                        })
                      }
                      className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground focus:border-border-strong focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="lesson-slug"
                      className="text-xs font-medium text-foreground"
                    >
                      Lesson slug
                    </label>
                    <input
                      id="lesson-slug"
                      type="text"
                      value={selectedLesson.slug}
                      onChange={(e) =>
                        patchLessonInState(selectedLesson.id, {
                          slug: e.target.value,
                        })
                      }
                      className="h-10 w-full rounded-xl border border-input bg-background px-3.5 font-mono text-xs text-foreground focus:border-border-strong focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="lesson-duration-seconds"
                        className="text-xs font-medium text-foreground"
                      >
                        Duration (seconds)
                      </label>
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {formatDuration(selectedLesson.videoDurationSeconds)}
                      </span>
                    </div>
                    <input
                      id="lesson-duration-seconds"
                      type="number"
                      min={0}
                      value={selectedLesson.videoDurationSeconds}
                      onChange={(e) =>
                        patchLessonInState(selectedLesson.id, {
                          videoDurationSeconds: Math.max(
                            0,
                            Number(e.target.value) || 0
                          ),
                        })
                      }
                      className="h-10 w-full rounded-xl border border-input bg-background px-3.5 font-mono text-sm text-foreground focus:border-border-strong focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label
                      htmlFor="lesson-summary"
                      className="text-xs font-medium text-foreground"
                    >
                      Summary
                    </label>
                    <textarea
                      id="lesson-summary"
                      rows={2}
                      value={selectedLesson.summary}
                      onChange={(e) =>
                        patchLessonInState(selectedLesson.id, {
                          summary: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-input bg-background p-3 text-sm text-foreground focus:border-border-strong focus:outline-none"
                    />
                  </div>
                </div>

                {/* Free Preview Toggle */}
                <div className="flex items-center justify-between rounded-xl border border-border bg-background/50 px-4 py-3">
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
                      Watchable by logged-out visitors before purchasing
                    </p>
                  </div>
                  <input
                    id="lesson-free-preview"
                    type="checkbox"
                    aria-describedby="lesson-free-preview-desc"
                    checked={selectedLesson.isFreePreview}
                    onChange={(e) =>
                      patchLessonInState(selectedLesson.id, {
                        isFreePreview: e.target.checked,
                      })
                    }
                    className="size-4 accent-primary cursor-pointer"
                  />
                </div>

                {/* Protected Lesson Video Upload via ImageKit */}
                <div className="space-y-3 rounded-xl border border-border bg-background/45 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Film className="size-4 text-primary" />
                      <span className="text-xs font-semibold text-foreground">
                        Lesson video (ImageKit Private)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {(selectedLesson.videoStatus === "processing" ||
                        selectedLesson.videoStatus === "failed") &&
                        selectedLesson.videoPath && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={savingLesson}
                            onClick={() =>
                              void persistLessonPatch(
                                selectedLesson.id,
                                { videoStatus: "ready" },
                                "Video marked as ready"
                              )
                            }
                            className="h-6 px-2 text-[11px]"
                          >
                            Mark ready
                          </Button>
                        )}
                      <Badge
                        variant={
                          selectedLesson.videoStatus === "ready"
                            ? "success"
                            : selectedLesson.videoStatus === "processing"
                              ? "warning"
                              : "outline"
                        }
                        className={cn(
                          "text-[10px] capitalize",
                          selectedLesson.videoStatus === "failed" &&
                            "border-destructive/40 bg-destructive/10 text-destructive"
                        )}
                      >
                        {selectedLesson.videoStatus}
                      </Badge>
                    </div>
                  </div>

                  <ImageKitUploader
                    intent="lesson_video"
                    courseId={course.id}
                    lessonId={selectedLesson.id}
                    label="Upload lesson video"
                    helperText="Uploads privately to /private/videos/... · Duration auto-detected"
                    accept="video/mp4,video/webm,video/quicktime"
                    maxSizeLabel="2 GB"
                    onUploaded={handleLessonVideoUploaded}
                  />

                  {selectedLesson.videoPath && (
                    <div className="space-y-3 border-t border-border pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="truncate font-mono text-[11px] text-muted-foreground">
                          {selectedLesson.videoPath}
                        </span>
                        <div className="flex items-center gap-2">
                          {isSelectedImageKitVideo && (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              disabled={loadingPreview}
                              onClick={() => void handlePreviewSignedVideo()}
                            >
                              {loadingPreview ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <Play className="size-3.5" />
                              )}
                              Preview signed video
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleClearLessonVideo()}
                            className="text-destructive hover:text-destructive"
                          >
                            <X className="size-3.5" />
                            Clear
                          </Button>
                        </div>
                      </div>

                      {signedPreviewUrl && (
                        <div className="relative aspect-video overflow-hidden rounded-lg border border-border bg-black">
                          <HlsVideoPlayer
                            key={`${selectedLesson.id}-${signedPreviewUrl}`}
                            lessonId={selectedLesson.id}
                            hlsManifestUrl={selectedHlsManifestUrl}
                            fallbackSignedUrl={signedPreviewUrl}
                          />
                        </div>
                      )}

                      {selectedYoutubeId && (
                        <div className="overflow-hidden rounded-lg border border-border bg-black">
                          <iframe
                            src={`https://www.youtube-nocookie.com/embed/${selectedYoutubeId}?rel=0&modestbranding=1`}
                            title={selectedLesson.title}
                            className="aspect-video w-full"
                            allowFullScreen
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Markdown Notes with Write / Preview Toggle */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="lesson-markdown-notes"
                      className="text-xs font-medium text-foreground"
                    >
                      Markdown notes
                    </label>
                    <div
                      role="tablist"
                      aria-label="Markdown editor view"
                      className="inline-flex rounded-lg border border-border bg-background p-0.5 text-[11px]"
                    >
                      {(["write", "preview"] as const).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          role="tab"
                          aria-selected={markdownTab === tab}
                          onClick={() => setMarkdownTab(tab)}
                          className={cn(
                            "rounded-md px-2.5 py-1 font-medium capitalize transition-colors cursor-pointer",
                            markdownTab === tab
                              ? "bg-secondary text-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>
                  </div>

                  {markdownTab === "write" ? (
                    <textarea
                      id="lesson-markdown-notes"
                      rows={7}
                      value={selectedLesson.markdownContent}
                      onChange={(e) =>
                        patchLessonInState(selectedLesson.id, {
                          markdownContent: e.target.value,
                        })
                      }
                      placeholder="Write GitHub Flavored Markdown notes, checklists, or fenced code snippets..."
                      className="w-full rounded-xl border border-input bg-background p-3.5 font-mono text-xs leading-relaxed text-foreground focus:border-border-strong focus:outline-none"
                    />
                  ) : (
                    <div className="min-h-[168px] rounded-xl border border-border bg-background/50 p-4">
                      <MarkdownPreview
                        content={selectedLesson.markdownContent}
                      />
                    </div>
                  )}
                </div>

                {/* Lesson Attachments & External Links */}
                <div className="space-y-4 rounded-xl border border-border bg-background/45 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-foreground">
                      Downloadable attachments &amp; links (
                      {selectedLesson.resources.length})
                    </h3>
                  </div>

                  {selectedLesson.resources.length > 0 && (
                    <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                      {selectedLesson.resources.map((res) => (
                        <div
                          key={res.id}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {res.type === "file" ? (
                              res.title.endsWith(".pdf") ? (
                                <FileText className="size-4 shrink-0 text-primary" />
                              ) : (
                                <FileCode2 className="size-4 shrink-0 text-primary" />
                              )
                            ) : (
                              <Link2 className="size-4 shrink-0 text-primary" />
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">
                                {res.title}
                              </p>
                              <p className="truncate font-mono text-[10px] text-muted-foreground">
                                {res.type === "file"
                                  ? `${formatFileSize(res.fileSizeBytes)} · ${res.filePath ?? ""}`
                                  : res.externalUrl}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDeleteResource(res.id)}
                            aria-label={`Remove ${res.title}`}
                            className="rounded p-1 text-destructive/80 hover:bg-secondary cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <ImageKitUploader
                    intent="attachment"
                    courseId={course.id}
                    lessonId={selectedLesson.id}
                    label="Upload private attachment (ImageKit)"
                    helperText="PDFs, ZIP source archives, slides, or code files"
                    accept=".pdf,.zip,.md,.ts,.tsx,.js,.json,.css,.sql,.txt,.png,.jpg,.webp"
                    maxSizeLabel="100 MB"
                    compact
                    onUploaded={handleAttachmentUploaded}
                  />

                  <form
                    onSubmit={handleAddExternalLink}
                    className="grid grid-cols-1 gap-2 border-t border-border pt-3 sm:grid-cols-[1fr_1.3fr_auto]"
                  >
                    <input
                      type="text"
                      aria-label="External link title"
                      value={linkTitle}
                      onChange={(e) => setLinkTitle(e.target.value)}
                      placeholder="Link title (e.g., GitHub Repo)"
                      className="h-9 rounded-lg border border-input bg-background px-3 text-xs text-foreground focus:outline-none"
                    />
                    <input
                      type="url"
                      aria-label="External link URL"
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      placeholder="https://github.com/..."
                      className="h-9 rounded-lg border border-input bg-background px-3 font-mono text-xs text-foreground focus:outline-none"
                    />
                    <Button
                      type="submit"
                      variant="secondary"
                      size="sm"
                      disabled={
                        addingLink || !linkTitle.trim() || !linkUrl.trim()
                      }
                    >
                      {addingLink ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Plus className="size-3.5" />
                      )}
                      Add link
                    </Button>
                  </form>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
