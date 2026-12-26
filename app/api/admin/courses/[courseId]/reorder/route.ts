import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { lessons, sections } from "@/db/schema";
import { isUuid } from "@/lib/admin-courses";
import { requireAdminApi } from "@/lib/auth/admin-api";
import { invalidateCourseCatalogCache } from "@/lib/cache-invalidation";

export async function PUT(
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
      sectionIds?: unknown;
      sectionId?: unknown;
      lessonIds?: unknown;
    };

    const now = new Date();

    if (Array.isArray(body.sectionIds) && body.sectionIds.length > 0) {
      const validIds = body.sectionIds.filter(
        (id): id is string => typeof id === "string" && isUuid(id)
      );
      if (validIds.length !== body.sectionIds.length) {
        return NextResponse.json(
          { error: "Invalid section IDs." },
          { status: 400 }
        );
      }

      const [first, ...rest] = validIds.map((id, index) =>
        db
          .update(sections)
          .set({ position: index, updatedAt: now })
          .where(and(eq(sections.id, id), eq(sections.courseId, courseId)))
      );
      await db.batch([first, ...rest]);
      invalidateCourseCatalogCache();
      return NextResponse.json({ ok: true });
    }

    if (
      typeof body.sectionId === "string" &&
      isUuid(body.sectionId) &&
      Array.isArray(body.lessonIds) &&
      body.lessonIds.length > 0
    ) {
      const targetSectionId = body.sectionId;
      const validLessonIds = body.lessonIds.filter(
        (id): id is string => typeof id === "string" && isUuid(id)
      );
      if (validLessonIds.length !== body.lessonIds.length) {
        return NextResponse.json(
          { error: "Invalid lesson IDs." },
          { status: 400 }
        );
      }

      const [first, ...rest] = validLessonIds.map((id, index) =>
        db
          .update(lessons)
          .set({
            sectionId: targetSectionId,
            position: index,
            updatedAt: now,
          })
          .where(and(eq(lessons.id, id), eq(lessons.courseId, courseId)))
      );
      await db.batch([first, ...rest]);
      invalidateCourseCatalogCache();
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json(
      { error: "Provide sectionIds or (sectionId + lessonIds) to reorder." },
      { status: 400 }
    );
  } catch (error) {
    console.error("PUT /api/admin/courses/[courseId]/reorder failed:", error);
    return NextResponse.json(
      { error: "Failed to save curriculum order." },
      { status: 500 }
    );
  }
}
