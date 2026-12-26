import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { lessonResources, lessons } from "@/db/schema";
import { isUuid } from "@/lib/admin-courses";
import { requireAdminApi } from "@/lib/auth/admin-api";

export async function DELETE(
  _request: Request,
  {
    params,
  }: {
    params: Promise<{
      courseId: string;
      lessonId: string;
      resourceId: string;
    }>;
  }
) {
  try {
    const authResult = await requireAdminApi();
    if (!authResult.ok) return authResult.response;

    const { courseId, lessonId, resourceId } = await params;
    if (!isUuid(courseId) || !isUuid(lessonId) || !isUuid(resourceId)) {
      return NextResponse.json({ error: "Invalid ID." }, { status: 400 });
    }

    const lesson = await db.query.lessons.findFirst({
      where: and(eq(lessons.id, lessonId), eq(lessons.courseId, courseId)),
      columns: { id: true },
    });
    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    }

    const deleted = await db
      .delete(lessonResources)
      .where(
        and(
          eq(lessonResources.id, resourceId),
          eq(lessonResources.lessonId, lessonId)
        )
      )
      .returning({ id: lessonResources.id });

    if (deleted.length === 0) {
      return NextResponse.json(
        { error: "Resource not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(
      "DELETE /api/admin/courses/[courseId]/lessons/[lessonId]/resources/[resourceId] failed:",
      error
    );
    return NextResponse.json(
      { error: "Failed to remove resource." },
      { status: 500 }
    );
  }
}
