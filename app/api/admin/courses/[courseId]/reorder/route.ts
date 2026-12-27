import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { lessons, sections } from "@/db/schema";
import { isUuid } from "@/lib/admin-courses";
import { requireAdminApi } from "@/lib/auth/admin-api";
import { invalidateCourseCatalogCache } from "@/lib/cache-invalidation";

const uuidSchema = z.uuid();

const uniqueUuidArraySchema = z
  .array(uuidSchema)
  .nonempty()
  .refine((ids) => new Set(ids).size === ids.length, {
    message: "Duplicate IDs are not allowed.",
  });

const reorderSchema = z.union([
  z
    .object({
      sectionIds: uniqueUuidArraySchema,
    })
    .strict(),
  z
    .object({
      sectionId: uuidSchema,
      lessonIds: uniqueUuidArraySchema,
    })
    .strict(),
]);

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

    const rawBody = await request.json().catch(() => null);
    const parsed = reorderSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "Provide unique non-empty UUID sectionIds or (sectionId + lessonIds) to reorder.",
        },
        { status: 400 }
      );
    }

    const now = new Date();

    if ("sectionIds" in parsed.data) {
      const [first, ...rest] = parsed.data.sectionIds.map((id, index) =>
        db
          .update(sections)
          .set({ position: index, updatedAt: now })
          .where(and(eq(sections.id, id), eq(sections.courseId, courseId)))
      );
      await db.batch([first, ...rest]);
      invalidateCourseCatalogCache();
      return NextResponse.json({ ok: true });
    }

    const { sectionId: targetSectionId, lessonIds } = parsed.data;
    const [first, ...rest] = lessonIds.map((id, index) =>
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
  } catch (error) {
    console.error("PUT /api/admin/courses/[courseId]/reorder failed:", error);
    return NextResponse.json(
      { error: "Failed to save curriculum order." },
      { status: 500 }
    );
  }
}
