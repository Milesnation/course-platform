import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { courses } from "@/db/schema";
import {
  deleteAdminCourseById,
  generateUniqueCourseSlug,
  getAdminCourseDetailById,
  isUuid,
  normalizeLevel,
} from "@/lib/admin-courses";
import { requireAdminApi } from "@/lib/auth/admin-api";
import { invalidateCourseCatalogCache } from "@/lib/cache-invalidation";

const VALID_STATUSES = new Set(["draft", "published", "archived"]);
const VALID_VIDEO_STATUSES = new Set(["none", "processing", "ready", "failed"]);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const authResult = await requireAdminApi();
    if (!authResult.ok) return authResult.response;

    const { courseId } = await params;
    const course = await getAdminCourseDetailById(courseId);
    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    return NextResponse.json({ course });
  } catch (error) {
    console.error("GET /api/admin/courses/[courseId] failed:", error);
    return NextResponse.json(
      { error: "Failed to load course details." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const authResult = await requireAdminApi();
    if (!authResult.ok) return authResult.response;

    const { courseId } = await params;
    if (!isUuid(courseId)) {
      return NextResponse.json(
        { error: "Invalid course ID." },
        { status: 400 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      title?: unknown;
      slug?: unknown;
      subtitle?: unknown;
      description?: unknown;
      level?: unknown;
      status?: unknown;
      priceCents?: unknown;
      polarProductId?: unknown;
      thumbnailPath?: unknown;
      previewVideoPath?: unknown;
      previewVideoStatus?: unknown;
    };

    const updates: Partial<typeof courses.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (typeof body.title === "string") {
      const trimmed = body.title.trim();
      if (trimmed.length < 2 || trimmed.length > 140) {
        return NextResponse.json(
          { error: "Title must be between 2 and 140 characters." },
          { status: 400 }
        );
      }
      updates.title = trimmed;
    }

    if (typeof body.slug === "string" && body.slug.trim().length > 0) {
      updates.slug = await generateUniqueCourseSlug(body.slug, courseId);
    }

    if (typeof body.subtitle === "string") {
      updates.subtitle = body.subtitle.trim().slice(0, 220) || null;
    }

    if (typeof body.description === "string") {
      updates.description = body.description.trim();
    }

    if (typeof body.level === "string") {
      updates.level = normalizeLevel(body.level);
    }

    if (typeof body.status === "string") {
      if (!VALID_STATUSES.has(body.status)) {
        return NextResponse.json(
          { error: "Invalid course status." },
          { status: 400 }
        );
      }
      updates.status = body.status as "draft" | "published" | "archived";
    }

    if (
      typeof body.priceCents === "number" &&
      Number.isFinite(body.priceCents)
    ) {
      updates.priceCents = Math.max(0, Math.round(body.priceCents));
    }

    if (typeof body.polarProductId === "string") {
      const trimmed = body.polarProductId.trim();
      updates.polarProductId = trimmed.length > 0 ? trimmed : null;
    }

    if (body.thumbnailPath === null) {
      updates.thumbnailPath = null;
    } else if (typeof body.thumbnailPath === "string") {
      const trimmed = body.thumbnailPath.trim();
      updates.thumbnailPath = trimmed.length > 0 ? trimmed : null;
    }

    if (body.previewVideoPath === null) {
      updates.previewVideoPath = null;
      updates.previewVideoStatus = "none";
    } else if (typeof body.previewVideoPath === "string") {
      const trimmed = body.previewVideoPath.trim();
      updates.previewVideoPath = trimmed.length > 0 ? trimmed : null;
      if (trimmed.length === 0) {
        updates.previewVideoStatus = "none";
      } else if (body.previewVideoStatus === undefined) {
        updates.previewVideoStatus = "ready";
      }
    }

    if (
      typeof body.previewVideoStatus === "string" &&
      VALID_VIDEO_STATUSES.has(body.previewVideoStatus)
    ) {
      updates.previewVideoStatus = body.previewVideoStatus as
        | "none"
        | "processing"
        | "ready"
        | "failed";
    }

    const [updated] = await db
      .update(courses)
      .set(updates)
      .where(eq(courses.id, courseId))
      .returning({ id: courses.id });

    if (!updated) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    const detail = await getAdminCourseDetailById(courseId);
    invalidateCourseCatalogCache(detail?.slug);
    return NextResponse.json({ ok: true, course: detail });
  } catch (error) {
    console.error("PATCH /api/admin/courses/[courseId] failed:", error);
    return NextResponse.json(
      { error: "Failed to update course." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const authResult = await requireAdminApi();
    if (!authResult.ok) return authResult.response;

    const { courseId } = await params;
    const result = await deleteAdminCourseById(courseId);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    invalidateCourseCatalogCache();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/courses/[courseId] failed:", error);
    return NextResponse.json(
      { error: "Failed to delete course." },
      { status: 500 }
    );
  }
}
