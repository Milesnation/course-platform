import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { lessons, sections } from "@/db/schema";
import { generateUniqueLessonSlug, isUuid } from "@/lib/admin-courses";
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

    const body = (await request.json().catch(() => ({}))) as {
      sectionId?: unknown;
      title?: unknown;
    };

    const sectionId =
      typeof body.sectionId === "string" ? body.sectionId.trim() : "";
    if (!isUuid(sectionId)) {
      return NextResponse.json(
        { error: "Valid sectionId is required." },
        { status: 400 }
      );
    }

    const section = await db.query.sections.findFirst({
      where: and(eq(sections.id, sectionId), eq(sections.courseId, courseId)),
      columns: { id: true },
    });
    if (!section) {
      return NextResponse.json(
        { error: "Section not found in this course." },
        { status: 404 }
      );
    }

    const existingLessons = await db.query.lessons.findMany({
      where: eq(lessons.sectionId, sectionId),
      columns: { id: true, position: true },
    });

    const nextPosition =
      existingLessons.length > 0
        ? Math.max(...existingLessons.map((l) => l.position)) + 1
        : 0;

    const title =
      typeof body.title === "string" && body.title.trim().length > 0
        ? body.title.trim().slice(0, 140)
        : "Untitled lesson";

    const slug = await generateUniqueLessonSlug(courseId, title);

    const [created] = await db
      .insert(lessons)
      .values({
        courseId,
        sectionId,
        slug,
        title,
        summary: "Short summary of what students will build in this lesson.",
        markdownContent: "",
        videoPath: null,
        videoDurationSeconds: 0,
        videoStatus: "none",
        isFreePreview: false,
        position: nextPosition,
      })
      .returning();

    invalidateCourseCatalogCache();
    return NextResponse.json(
      {
        lesson: {
          id: created.id,
          courseId: created.courseId,
          sectionId: created.sectionId,
          slug: created.slug,
          title: created.title,
          summary: created.summary ?? "",
          markdownContent: created.markdownContent ?? "",
          videoPath: created.videoPath ?? null,
          videoDurationSeconds: created.videoDurationSeconds ?? 0,
          videoStatus: created.videoStatus,
          isFreePreview: created.isFreePreview,
          position: created.position,
          resources: [],
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/courses/[courseId]/lessons failed:", error);
    return NextResponse.json(
      { error: "Failed to create lesson." },
      { status: 500 }
    );
  }
}
