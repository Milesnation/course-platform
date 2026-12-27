import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { lessons } from "@/db/schema";
import { generateUniqueLessonSlug, isUuid } from "@/lib/admin-courses";
import { requireAdminApi } from "@/lib/auth/admin-api";
import { invalidateCourseCatalogCache } from "@/lib/cache-invalidation";
import { isAllowedLessonVideoPath } from "@/lib/imagekit";

const VALID_VIDEO_STATUSES = new Set(["none", "processing", "ready", "failed"]);

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ courseId: string; lessonId: string }> }
) {
  try {
    const authResult = await requireAdminApi();
    if (!authResult.ok) return authResult.response;

    const { courseId, lessonId } = await params;
    if (!isUuid(courseId) || !isUuid(lessonId)) {
      return NextResponse.json({ error: "Invalid ID." }, { status: 400 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      title?: unknown;
      slug?: unknown;
      summary?: unknown;
      markdownContent?: unknown;
      videoPath?: unknown;
      videoDurationSeconds?: unknown;
      videoStatus?: unknown;
      isFreePreview?: unknown;
    };

    const updates: Partial<typeof lessons.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (typeof body.title === "string") {
      const trimmed = body.title.trim();
      if (trimmed.length < 1 || trimmed.length > 140) {
        return NextResponse.json(
          { error: "Lesson title must be between 1 and 140 characters." },
          { status: 400 }
        );
      }
      updates.title = trimmed;
    }

    if (typeof body.slug === "string" && body.slug.trim().length > 0) {
      updates.slug = await generateUniqueLessonSlug(
        courseId,
        body.slug,
        lessonId
      );
    }

    if (typeof body.summary === "string") {
      updates.summary = body.summary.trim() || null;
    }

    if (typeof body.markdownContent === "string") {
      updates.markdownContent = body.markdownContent;
    }

    if (body.videoPath === null) {
      updates.videoPath = null;
      updates.videoStatus = "none";
    } else if (typeof body.videoPath === "string") {
      const trimmed = body.videoPath.trim();
      if (trimmed.length === 0) {
        updates.videoPath = null;
        updates.videoStatus = "none";
      } else {
        if (!isAllowedLessonVideoPath(trimmed, courseId, lessonId)) {
          return NextResponse.json(
            {
              error: `videoPath must start with /private/videos/${courseId}/${lessonId}/`,
            },
            { status: 400 }
          );
        }
        updates.videoPath = trimmed;
        if (body.videoStatus === undefined) {
          updates.videoStatus = "ready";
        }
      }
    } else if (body.videoPath !== undefined) {
      return NextResponse.json(
        { error: "videoPath must be a string or null." },
        { status: 400 }
      );
    }

    if (
      typeof body.videoDurationSeconds === "number" &&
      Number.isFinite(body.videoDurationSeconds)
    ) {
      updates.videoDurationSeconds = Math.max(
        0,
        Math.round(body.videoDurationSeconds)
      );
    }

    if (
      typeof body.videoStatus === "string" &&
      VALID_VIDEO_STATUSES.has(body.videoStatus)
    ) {
      updates.videoStatus = body.videoStatus as
        | "none"
        | "processing"
        | "ready"
        | "failed";
    }

    if (typeof body.isFreePreview === "boolean") {
      updates.isFreePreview = body.isFreePreview;
    }

    const [updated] = await db
      .update(lessons)
      .set(updates)
      .where(and(eq(lessons.id, lessonId), eq(lessons.courseId, courseId)))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    }

    invalidateCourseCatalogCache();

    return NextResponse.json({
      ok: true,
      lesson: {
        id: updated.id,
        courseId: updated.courseId,
        sectionId: updated.sectionId,
        slug: updated.slug,
        title: updated.title,
        summary: updated.summary ?? "",
        markdownContent: updated.markdownContent ?? "",
        videoPath: updated.videoPath ?? null,
        videoDurationSeconds: updated.videoDurationSeconds ?? 0,
        videoStatus: updated.videoStatus,
        isFreePreview: updated.isFreePreview,
        position: updated.position,
      },
    });
  } catch (error) {
    console.error(
      "PATCH /api/admin/courses/[courseId]/lessons/[lessonId] failed:",
      error
    );
    return NextResponse.json(
      { error: "Failed to update lesson." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ courseId: string; lessonId: string }> }
) {
  try {
    const authResult = await requireAdminApi();
    if (!authResult.ok) return authResult.response;

    const { courseId, lessonId } = await params;
    if (!isUuid(courseId) || !isUuid(lessonId)) {
      return NextResponse.json({ error: "Invalid ID." }, { status: 400 });
    }

    const deleted = await db
      .delete(lessons)
      .where(and(eq(lessons.id, lessonId), eq(lessons.courseId, courseId)))
      .returning({ id: lessons.id });

    if (deleted.length === 0) {
      return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    }

    invalidateCourseCatalogCache();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(
      "DELETE /api/admin/courses/[courseId]/lessons/[lessonId] failed:",
      error
    );
    return NextResponse.json(
      { error: "Failed to delete lesson." },
      { status: 500 }
    );
  }
}
