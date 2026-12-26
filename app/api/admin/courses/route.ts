import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { db } from "@/db";
import { courses } from "@/db/schema";
import {
  generateUniqueCourseSlug,
  listAdminCoursesFromDb,
  normalizeLevel,
} from "@/lib/admin-courses";
import { requireAdminApi } from "@/lib/auth/admin-api";
import { invalidateCourseCatalogCache } from "@/lib/cache-invalidation";
import { resolvePublicMediaUrl } from "@/lib/imagekit";

const VALID_STATUSES = new Set(["draft", "published", "archived"]);

export async function GET() {
  try {
    const authResult = await requireAdminApi();
    if (!authResult.ok) return authResult.response;

    const courseList = await listAdminCoursesFromDb();
    return NextResponse.json({ courses: courseList });
  } catch (error) {
    unstable_rethrow(error);
    console.error("GET /api/admin/courses failed:", error);
    return NextResponse.json(
      { error: "Failed to load admin courses." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if (!authResult.ok) return authResult.response;

    const body = (await request.json().catch(() => ({}))) as {
      title?: unknown;
      subtitle?: unknown;
      description?: unknown;
      level?: unknown;
      priceCents?: unknown;
      thumbnailPath?: unknown;
      status?: unknown;
    };

    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (title.length < 2 || title.length > 140) {
      return NextResponse.json(
        { error: "Course title must be between 2 and 140 characters." },
        { status: 400 }
      );
    }

    const subtitle =
      typeof body.subtitle === "string" && body.subtitle.trim().length > 0
        ? body.subtitle.trim().slice(0, 220)
        : "Short course hook — edit in the course studio.";

    const description =
      typeof body.description === "string" && body.description.trim().length > 0
        ? body.description.trim()
        : "Draft course description. Add what students will build and master.";

    const level = normalizeLevel(
      typeof body.level === "string" ? body.level : undefined
    );

    const priceCents =
      typeof body.priceCents === "number" && Number.isFinite(body.priceCents)
        ? Math.max(0, Math.round(body.priceCents))
        : 2500;

    const thumbnailPath =
      typeof body.thumbnailPath === "string" &&
      body.thumbnailPath.trim().length > 0
        ? body.thumbnailPath.trim()
        : "/images/course-fullstack.jpg";

    const status =
      typeof body.status === "string" && VALID_STATUSES.has(body.status)
        ? (body.status as "draft" | "published" | "archived")
        : "draft";

    const slug = await generateUniqueCourseSlug(title);

    const [inserted] = await db
      .insert(courses)
      .values({
        slug,
        title,
        subtitle,
        description,
        level,
        thumbnailPath,
        previewVideoPath: null,
        previewVideoStatus: "none",
        priceCents,
        polarProductId: null,
        status,
        sortOrder: 0,
      })
      .returning();

    invalidateCourseCatalogCache(inserted.slug);

    return NextResponse.json(
      {
        course: {
          id: inserted.id,
          slug: inserted.slug,
          title: inserted.title,
          subtitle: inserted.subtitle ?? "",
          level: normalizeLevel(inserted.level),
          thumbnailUrl: resolvePublicMediaUrl(inserted.thumbnailPath),
          priceCents: inserted.priceCents,
          status: inserted.status,
          sectionCount: 0,
          lessonCount: 0,
          ordersCount: 0,
          updatedAt: inserted.updatedAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/courses failed:", error);
    return NextResponse.json(
      { error: "Failed to create course." },
      { status: 500 }
    );
  }
}
