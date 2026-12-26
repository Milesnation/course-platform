import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { lessonResources, lessons } from "@/db/schema";
import { isUuid } from "@/lib/admin-courses";
import { requireAdminApi } from "@/lib/auth/admin-api";

export async function POST(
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

    const lesson = await db.query.lessons.findFirst({
      where: and(eq(lessons.id, lessonId), eq(lessons.courseId, courseId)),
      columns: { id: true },
    });
    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      type?: unknown;
      title?: unknown;
      filePath?: unknown;
      fileSizeBytes?: unknown;
      mimeType?: unknown;
      externalUrl?: unknown;
    };

    const type = body.type === "file" || body.type === "link" ? body.type : null;
    if (!type) {
      return NextResponse.json(
        { error: "Resource type must be 'file' or 'link'." },
        { status: 400 }
      );
    }

    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (title.length < 1 || title.length > 160) {
      return NextResponse.json(
        { error: "Resource title is required." },
        { status: 400 }
      );
    }

    let filePath: string | null = null;
    let fileSizeBytes: number | null = null;
    let mimeType: string | null = null;
    let externalUrl: string | null = null;

    if (type === "file") {
      filePath = typeof body.filePath === "string" ? body.filePath.trim() : "";
      if (!filePath.startsWith("/")) {
        return NextResponse.json(
          { error: "Valid ImageKit filePath is required for file resources." },
          { status: 400 }
        );
      }
      if (
        typeof body.fileSizeBytes === "number" &&
        Number.isFinite(body.fileSizeBytes)
      ) {
        fileSizeBytes = Math.max(0, Math.round(body.fileSizeBytes));
      }
      if (typeof body.mimeType === "string" && body.mimeType.trim()) {
        mimeType = body.mimeType.trim().slice(0, 120);
      }
    } else {
      const rawUrl =
        typeof body.externalUrl === "string" ? body.externalUrl.trim() : "";
      let parsed: URL;
      try {
        parsed = new URL(rawUrl);
      } catch {
        return NextResponse.json(
          { error: "External link must be a valid https:// URL." },
          { status: 400 }
        );
      }
      if (parsed.protocol !== "https:") {
        return NextResponse.json(
          { error: "External link must use https://." },
          { status: 400 }
        );
      }
      externalUrl = parsed.toString();
    }

    const existing = await db.query.lessonResources.findMany({
      where: eq(lessonResources.lessonId, lessonId),
      columns: { position: true },
    });
    const nextPosition =
      existing.length > 0
        ? Math.max(...existing.map((r) => r.position)) + 1
        : 0;

    const [created] = await db
      .insert(lessonResources)
      .values({
        lessonId,
        type,
        title,
        filePath,
        fileSizeBytes,
        mimeType,
        externalUrl,
        position: nextPosition,
      })
      .returning();

    return NextResponse.json({ resource: created }, { status: 201 });
  } catch (error) {
    console.error(
      "POST /api/admin/courses/[courseId]/lessons/[lessonId]/resources failed:",
      error
    );
    return NextResponse.json(
      { error: "Failed to add lesson resource." },
      { status: 500 }
    );
  }
}
