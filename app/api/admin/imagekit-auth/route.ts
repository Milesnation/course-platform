import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-api";
import {
  createImageKitUploadAuth,
  ImageKitUploadValidationError,
  isImageKitConfigured,
  type ImageKitUploadIntent,
} from "@/lib/imagekit";

const VALID_INTENTS = new Set<ImageKitUploadIntent>([
  "thumbnail",
  "trailer",
  "lesson_video",
  "attachment",
]);

export async function POST(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if (!authResult.ok) return authResult.response;

    if (!isImageKitConfigured()) {
      return NextResponse.json(
        {
          error:
            "ImageKit credentials are missing. Configure NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY, NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT, and IMAGEKIT_PRIVATE_KEY in .env.",
        },
        { status: 503 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      intent?: unknown;
      courseId?: unknown;
      lessonId?: unknown;
    };

    const intent =
      typeof body.intent === "string"
        ? (body.intent as ImageKitUploadIntent)
        : null;

    if (!intent || !VALID_INTENTS.has(intent)) {
      return NextResponse.json(
        {
          error:
            "Valid upload intent is required (thumbnail, trailer, lesson_video, or attachment).",
        },
        { status: 400 }
      );
    }

    if (
      (body.courseId !== undefined && typeof body.courseId !== "string") ||
      (body.lessonId !== undefined && typeof body.lessonId !== "string")
    ) {
      return NextResponse.json(
        { error: "courseId and lessonId must be valid UUID strings." },
        { status: 400 }
      );
    }

    const courseId =
      typeof body.courseId === "string" ? body.courseId.trim() : undefined;
    const lessonId =
      typeof body.lessonId === "string" ? body.lessonId.trim() : undefined;

    const authParams = createImageKitUploadAuth({
      intent,
      courseId,
      lessonId,
    });

    return NextResponse.json(authParams);
  } catch (error) {
    if (error instanceof ImageKitUploadValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("POST /api/admin/imagekit-auth failed:", error);
    return NextResponse.json(
      { error: "Failed to generate ImageKit upload parameters." },
      { status: 500 }
    );
  }
}
