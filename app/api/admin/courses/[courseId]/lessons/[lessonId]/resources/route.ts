import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { lessonResources, lessons } from "@/db/schema";
import { isUuid } from "@/lib/admin-courses";
import { requireAdminApi } from "@/lib/auth/admin-api";
import { isAllowedLessonAttachmentPath } from "@/lib/imagekit";

const titleSchema = z
  .string({ error: "Resource title is required." })
  .trim()
  .min(1, "Resource title is required.")
  .max(160, "Resource title is required.");

const externalUrlSchema = z
  .string({ error: "External link must be a valid https:// URL." })
  .trim()
  .transform((rawUrl, ctx) => {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      ctx.addIssue({
        code: "custom",
        message: "External link must be a valid https:// URL.",
      });
      return z.NEVER;
    }
    if (parsed.protocol !== "https:") {
      ctx.addIssue({
        code: "custom",
        message: "External link must use https://.",
      });
      return z.NEVER;
    }
    return parsed.toString();
  });

function createResourceSchema(courseId: string, lessonId: string) {
  return z.discriminatedUnion(
    "type",
    [
      z.object({
        type: z.literal("file"),
        title: titleSchema,
        filePath: z
          .string({
            error: "Valid ImageKit filePath is required for file resources.",
          })
          .trim()
          .refine(
            (value) =>
              value.startsWith("/") &&
              isAllowedLessonAttachmentPath(value, courseId, lessonId),
            "Valid ImageKit filePath is required for file resources."
          ),
        fileSizeBytes: z
          .number()
          .finite()
          .transform((n) => Math.max(0, Math.round(n)))
          .nullish()
          .transform((v) => v ?? null),
        mimeType: z
          .string()
          .trim()
          .transform((v) => (v ? v.slice(0, 120) : null))
          .nullish()
          .transform((v) => v ?? null),
      }),
      z.object({
        type: z.literal("link"),
        title: titleSchema,
        externalUrl: externalUrlSchema,
      }),
    ],
    { error: "Resource type must be 'file' or 'link'." }
  );
}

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

    const rawBody = await request.json().catch(() => null);
    const parsed = createResourceSchema(courseId, lessonId).safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        { error: firstIssue?.message || "Invalid lesson resource payload." },
        { status: 400 }
      );
    }

    const existing = await db.query.lessonResources.findMany({
      where: eq(lessonResources.lessonId, lessonId),
      columns: { position: true },
    });
    const nextPosition =
      existing.length > 0
        ? Math.max(...existing.map((r) => r.position)) + 1
        : 0;

    const data = parsed.data;
    const [created] = await db
      .insert(lessonResources)
      .values(
        data.type === "file"
          ? {
              lessonId,
              type: data.type,
              title: data.title,
              filePath: data.filePath,
              fileSizeBytes: data.fileSizeBytes,
              mimeType: data.mimeType,
              externalUrl: null,
              position: nextPosition,
            }
          : {
              lessonId,
              type: data.type,
              title: data.title,
              filePath: null,
              fileSizeBytes: null,
              mimeType: null,
              externalUrl: data.externalUrl,
              position: nextPosition,
            }
      )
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
