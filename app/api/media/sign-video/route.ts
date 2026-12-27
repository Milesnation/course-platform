import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { lessons } from "@/db/schema";
import { hasUserCourseAccessBySlugFromDb } from "@/db/queries";
import { isUuid } from "@/lib/admin-courses";
import { getAuthenticatedProfile } from "@/lib/auth/server";
import {
  createSignedImageKitUrl,
  extractImageKitRelativePath,
  getImageKitUrlEndpoint,
  isImageKitConfigured,
  resolveAllowedLessonMediaPath,
} from "@/lib/imagekit";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    if (!isImageKitConfigured()) {
      return NextResponse.json(
        { error: "ImageKit media signing is not configured." },
        { status: 503 }
      );
    }

    const ip = getClientIp(request);
    const rate = checkRateLimit({
      key: `sign-video:${ip}`,
      limit: 120,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many media signing requests. Please wait a moment." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      lessonId?: unknown;
      url?: unknown;
    };
    const lessonId =
      typeof body.lessonId === "string" ? body.lessonId.trim() : "";
    const requestedUrl =
      typeof body.url === "string" && body.url.trim().length > 0
        ? body.url.trim()
        : null;

    if (!isUuid(lessonId)) {
      return NextResponse.json(
        { error: "Valid lessonId is required." },
        { status: 400 }
      );
    }

    const lesson = await db.query.lessons.findFirst({
      where: eq(lessons.id, lessonId),
      with: {
        course: {
          columns: { id: true, slug: true, status: true },
        },
      },
    });

    if (!lesson || !lesson.course) {
      return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    }

    // Strictly sign ONLY the stored lesson.videoPath (or an HLS rendition/segment under it) —
    // prevents arbitrary URL signing oracle.
    const relativePath = extractImageKitRelativePath(lesson.videoPath);
    if (!relativePath) {
      return NextResponse.json(
        { error: "This lesson does not have an ImageKit video attached." },
        { status: 404 }
      );
    }

    let pathToSign = relativePath;
    if (requestedUrl) {
      const endpoint = getImageKitUrlEndpoint();
      const allowedPath = resolveAllowedLessonMediaPath({
        requestedUrl,
        lessonVideoPath: relativePath,
        urlEndpoint: endpoint,
      });
      if (!allowedPath) {
        return NextResponse.json(
          { error: "Requested media URL does not belong to this lesson." },
          { status: 403 }
        );
      }
      pathToSign = allowedPath;
    }

    if (!lesson.isFreePreview) {
      const profile = await getAuthenticatedProfile();
      if (!profile) {
        return NextResponse.json(
          { error: "Sign in to watch this lesson." },
          { status: 401 }
        );
      }

      const canAccess =
        profile.role === "admin" ||
        (await hasUserCourseAccessBySlugFromDb(
          profile.id,
          lesson.course.slug
        ));

      if (!canAccess) {
        return NextResponse.json(
          { error: "Unlock this course to watch this lesson." },
          { status: 403 }
        );
      }
    }

    const expiresInSeconds = 300;
    const signedUrl = createSignedImageKitUrl({
      path: pathToSign,
      expiresInSeconds,
    });

    return NextResponse.json({ signedUrl, expiresInSeconds });
  } catch (error) {
    console.error("POST /api/media/sign-video failed:", error);
    return NextResponse.json(
      { error: "Failed to sign video URL." },
      { status: 500 }
    );
  }
}
