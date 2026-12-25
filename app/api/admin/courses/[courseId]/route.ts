import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { courses } from "@/db/schema";
import { deleteAdminCourseById, isUuid } from "@/lib/admin-courses";
import { getAuthenticatedProfile } from "@/lib/auth/server";

const VALID_STATUSES = new Set(["draft", "published", "archived"]);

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

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const authResult = await requireAdminApi();
    if (!authResult.ok) return authResult.response;

    const { courseId } = await params;
    if (!isUuid(courseId)) {
      return NextResponse.json({ error: "Invalid course ID." }, { status: 400 });
    }

    const body = (await request.json()) as {
      title?: unknown;
      description?: unknown;
      status?: unknown;
      priceCents?: unknown;
      polarProductId?: unknown;
    };

    const updates: Partial<typeof courses.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (typeof body.title === "string") {
      const trimmed = body.title.trim();
      if (trimmed.length < 2 || trimmed.length > 140) {
        return NextResponse.json(
          { error: "Title must be between 2 and 140 characters." },
          { status: 400 }
        );
      }
      updates.title = trimmed;
    }

    if (typeof body.description === "string") {
      updates.description = body.description.trim();
    }

    if (typeof body.status === "string") {
      if (!VALID_STATUSES.has(body.status)) {
        return NextResponse.json(
          { error: "Invalid course status." },
          { status: 400 }
        );
      }
      updates.status = body.status as "draft" | "published" | "archived";
    }

    if (typeof body.priceCents === "number" && Number.isFinite(body.priceCents)) {
      updates.priceCents = Math.max(0, Math.round(body.priceCents));
    }

    if (typeof body.polarProductId === "string") {
      const trimmed = body.polarProductId.trim();
      updates.polarProductId = trimmed.length > 0 ? trimmed : null;
    }

    const [updated] = await db
      .update(courses)
      .set(updates)
      .where(eq(courses.id, courseId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, course: updated });
  } catch (error) {
    console.error("PATCH /api/admin/courses/[courseId] failed:", error);
    return NextResponse.json(
      { error: "Failed to update course." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const authResult = await requireAdminApi();
    if (!authResult.ok) return authResult.response;

    const { courseId } = await params;
    const result = await deleteAdminCourseById(courseId);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/courses/[courseId] failed:", error);
    return NextResponse.json(
      { error: "Failed to delete course." },
      { status: 500 }
    );
  }
}
