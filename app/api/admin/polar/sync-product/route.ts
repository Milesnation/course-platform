import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { courses } from "@/db/schema";
import { isUuid } from "@/lib/admin-courses";
import { requireAdminApi } from "@/lib/auth/admin-api";
import {
  extractPolarProductPriceCents,
  getPolarClient,
  isPolarConfigured,
} from "@/lib/polar";

const syncSchema = z.object({
  polarProductId: z.string().trim().min(1),
  courseId: z.string().trim().optional(),
});

export async function POST(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if (!authResult.ok) return authResult.response;

    if (!isPolarConfigured()) {
      return NextResponse.json(
        {
          error:
            "POLAR_ACCESS_TOKEN is not configured. Add it to .env to sync prices from Polar.",
        },
        { status: 503 }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = syncSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "A valid polarProductId is required." },
        { status: 400 }
      );
    }

    const { polarProductId, courseId } = parsed.data;
    const polar = getPolarClient();
    const product = await polar.products.get(polarProductId);

    const priceCents = extractPolarProductPriceCents(product);
    if (priceCents === null) {
      return NextResponse.json(
        {
          error:
            "Polar product does not have a fixed USD price configured.",
        },
        { status: 422 }
      );
    }

    if (courseId && isUuid(courseId)) {
      const [updated] = await db
        .update(courses)
        .set({
          polarProductId,
          priceCents,
          updatedAt: new Date(),
        })
        .where(eq(courses.id, courseId))
        .returning({ slug: courses.slug });

      revalidateTag("courses", { expire: 0 });
      if (updated?.slug) {
        revalidateTag(`course:${updated.slug}`, { expire: 0 });
      }
    }

    return NextResponse.json({
      ok: true,
      polarProductId: product.id,
      productName: product.name,
      priceCents,
      isRecurring: product.is_recurring,
      isArchived: product.is_archived,
    });
  } catch (error) {
    console.error("POST /api/admin/polar/sync-product failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `Polar sync failed: ${error.message}`
            : "Could not sync product from Polar.",
      },
      { status: 502 }
    );
  }
}
