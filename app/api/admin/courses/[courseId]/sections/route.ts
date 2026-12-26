import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, sections } from "@/db/schema";
import { isUuid } from "@/lib/admin-courses";
import { requireAdminApi } from "@/lib/auth/admin-api";
import { invalidateCourseCatalogCache } from "@/lib/cache-invalidation";

export async function POST(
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

    const course = await db.query.courses.findFirst({
      where: eq(courses.id, courseId),
      columns: { id: true },
    });
    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      title?: unknown;
    };

    const existingSections = await db.query.sections.findMany({
      where: eq(sections.courseId, courseId),
      columns: { id: true, position: true },
    });

    const nextPosition =
      existingSections.length > 0
        ? Math.max(...existingSections.map((s) => s.position)) + 1
        : 0;

    const title =
      typeof body.title === "string" && body.title.trim().length > 0
        ? body.title.trim().slice(0, 140)
        : `Section ${existingSections.length + 1}`;

    const [created] = await db
      .insert(sections)
      .values({
        courseId,
        title,
        position: nextPosition,
      })
      .returning();

    invalidateCourseCatalogCache();
    return NextResponse.json(
      {
        section: {
          id: created.id,
          courseId: created.courseId,
          title: created.title,
          position: created.position,
          lessons: [],
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/courses/[courseId]/sections failed:", error);
    return NextResponse.json(
      { error: "Failed to create section." },
      { status: 500 }
    );
  }
}
