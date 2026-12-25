import { NextResponse } from "next/server";
import { db } from "@/db";
import { courses } from "@/db/schema";
import {
  generateUniqueCourseSlug,
  listAdminCoursesSummary,
} from "@/lib/admin-courses";
import { getAuthenticatedProfile } from "@/lib/auth/server";
import { PUBLIC_COURSES } from "@/lib/catalog-public";

async function requireAdminApi() {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (profile.role !== "admin") {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { ok: true as const, profile };
}

export async function GET() {
  try {
    const authResult = await requireAdminApi();
    if (!authResult.ok) return authResult.response;

    const { customDbCourses } = await listAdminCoursesSummary();
    return NextResponse.json({
      courses: [...customDbCourses, ...PUBLIC_COURSES],
    });
  } catch (error) {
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

    const body = (await request.json()) as { title?: unknown };
    const title = typeof body.title === "string" ? body.title.trim() : "";

    if (title.length < 2 || title.length > 140) {
      return NextResponse.json(
        { error: "Course title must be between 2 and 140 characters." },
        { status: 400 }
      );
    }

    const slug = await generateUniqueCourseSlug(title);
    const subtitle =
      "Draft course subtitle — click Edit to add sections and lessons.";
    const description = "Draft course description.";

    const [inserted] = await db
      .insert(courses)
      .values({
        slug,
        title,
        subtitle,
        description,
        level: "Intermediate",
        thumbnailPath: "/images/course-fullstack.jpg",
        previewVideoPath: "youtube:Sklc_fQBmcs",
        previewVideoStatus: "ready",
        priceCents: 2500,
        polarProductId: null,
        status: "draft",
        sortOrder: 0,
      })
      .returning();

    return NextResponse.json(
      {
        course: {
          id: inserted.id,
          slug: inserted.slug,
          title: inserted.title,
          subtitle: inserted.subtitle ?? subtitle,
          description: inserted.description,
          thumbnail: inserted.thumbnailPath ?? "/images/course-fullstack.jpg",
          trailerYoutubeId: "Sklc_fQBmcs",
          priceCents: inserted.priceCents,
          polarProductId: inserted.polarProductId ?? "",
          status: inserted.status,
          level: "Intermediate" as const,
          category: "Web Development",
          topics: ["web-dev" as const],
          updatedAt: "Just now",
          ordersCount: 0,
          sections: [],
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/courses failed:", error);
    return NextResponse.json(
      { error: "Failed to create draft course." },
      { status: 500 }
    );
  }
}
