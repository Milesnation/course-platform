import { NextResponse } from "next/server";
import { hasUserCourseAccessBySlugFromDb } from "@/db/queries";
import { getAuthenticatedProfile } from "@/lib/auth/server";
import {
  buildDownloadPayload,
  findResourceContextById,
} from "@/lib/resource-download";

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
