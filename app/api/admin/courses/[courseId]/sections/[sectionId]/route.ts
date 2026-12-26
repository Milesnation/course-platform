import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { sections } from "@/db/schema";
import { isUuid } from "@/lib/admin-courses";
import { requireAdminApi } from "@/lib/auth/admin-api";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ courseId: string; sectionId: string }> }
) {
  try {
    const authResult = await requireAdminApi();
    if (!authResult.ok) return authResult.response;

    const { courseId, sectionId } = await params;
    if (!isUuid(courseId) || !isUuid(sectionId)) {
      return NextResponse.json({ error: "Invalid ID." }, { status: 400 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      title?: unknown;
    };
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (title.length < 1 || title.length > 140) {
      return NextResponse.json(
        { error: "Section title must be between 1 and 140 characters." },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(sections)
      .set({ title, updatedAt: new Date() })
      .where(and(eq(sections.id, sectionId), eq(sections.courseId, courseId)))
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Section not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, section: updated });
  } catch (error) {
    console.error(
      "PATCH /api/admin/courses/[courseId]/sections/[sectionId] failed:",
      error
    );
    return NextResponse.json(
      { error: "Failed to update section." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ courseId: string; sectionId: string }> }
) {
  try {
    const authResult = await requireAdminApi();
    if (!authResult.ok) return authResult.response;

    const { courseId, sectionId } = await params;
    if (!isUuid(courseId) || !isUuid(sectionId)) {
      return NextResponse.json({ error: "Invalid ID." }, { status: 400 });
    }

    const deleted = await db
      .delete(sections)
      .where(and(eq(sections.id, sectionId), eq(sections.courseId, courseId)))
      .returning({ id: sections.id });

    if (deleted.length === 0) {
      return NextResponse.json(
        { error: "Section not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(
      "DELETE /api/admin/courses/[courseId]/sections/[sectionId] failed:",
      error
    );
    return NextResponse.json(
      { error: "Failed to delete section." },
      { status: 500 }
    );
  }
}
