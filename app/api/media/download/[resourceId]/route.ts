import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { lessonResources } from "@/db/schema";
import { hasUserCourseAccessBySlugFromDb } from "@/db/queries";
import { isUuid } from "@/lib/admin-courses";
import { getAuthenticatedProfile } from "@/lib/auth/server";
import {
  createSignedImageKitUrl,
  extractImageKitRelativePath,
  isImageKitConfigured,
} from "@/lib/imagekit";
import {
  buildDownloadPayload,
  findResourceContextById,
} from "@/lib/resource-download";

function sanitizeFilename(name: string): string {
  const cleaned = name
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^\.+/, "");
  return cleaned || "lesson-resource";
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ resourceId: string }> }
) {
  try {
    const { resourceId } = await params;
    const trimmedId = resourceId?.trim();
    if (!trimmedId) {
      return NextResponse.json(
        { error: "Resource ID is required." },
        { status: 400 }
      );
    }

    // Check if this is a Postgres-backed ImageKit private attachment
    let dbFilePath: string | null = null;
    if (isUuid(trimmedId)) {
      const dbRow = await db.query.lessonResources.findFirst({
        where: eq(lessonResources.id, trimmedId),
        columns: { filePath: true, type: true },
      });
      if (dbRow?.type === "file" && dbRow.filePath) {
        dbFilePath = dbRow.filePath;
      }
    }

    const ctx = await findResourceContextById(trimmedId);
    if (!ctx || ctx.resourceType !== "file") {
      return NextResponse.json(
        { error: "Downloadable resource not found." },
        { status: 404 }
      );
    }

    if (!ctx.isFreePreview) {
      const profile = await getAuthenticatedProfile();
      if (!profile) {
        return NextResponse.json(
          { error: "Sign in to download this lesson resource." },
          { status: 401 }
        );
      }

      const canAccess =
        profile.role === "admin" ||
        (await hasUserCourseAccessBySlugFromDb(profile.id, ctx.courseSlug));

      if (!canAccess) {
        return NextResponse.json(
          { error: "Unlock this course to download this resource." },
          { status: 403 }
        );
      }
    }

    // If this attachment was uploaded to ImageKit, fetch via short-lived signed URL and stream cleanly
    const imageKitPath = extractImageKitRelativePath(dbFilePath);
    if (imageKitPath && isImageKitConfigured()) {
      const signedUrl = createSignedImageKitUrl({
        path: imageKitPath,
        expiresInSeconds: 120,
        attachment: true,
      });

      const upstream = await fetch(signedUrl, {
        signal: AbortSignal.timeout(20_000),
      });
      if (upstream.ok && upstream.body) {
        const filename = sanitizeFilename(ctx.resourceTitle);
        const contentType =
          upstream.headers.get("content-type") || "application/octet-stream";
        const contentLength = upstream.headers.get("content-length");

        return new Response(upstream.body, {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Content-Disposition": `attachment; filename="${filename}"`,
            ...(contentLength ? { "Content-Length": contentLength } : {}),
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }
    }

    // Fallback for seeded catalog sample resources
    const { filename, mimeType, body } = buildDownloadPayload(ctx);

    return new Response(new Uint8Array(body), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(body.byteLength),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("GET /api/media/download/[resourceId] failed:", error);
    return NextResponse.json(
      { error: "Failed to prepare download." },
      { status: 500 }
    );
  }
}
