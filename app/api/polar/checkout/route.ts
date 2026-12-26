import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { courses, entitlements } from "@/db/schema";
import { isUuid } from "@/lib/admin-courses";
import { getAuthenticatedProfile } from "@/lib/auth/server";
import { getDuplicatePurchaseReason } from "@/lib/entitlements";
import {
  getAppUrl,
  getPolarClient,
  getPolarLifetimeProductId,
  getPolarMonthlyProductId,
  isPolarConfigured,
} from "@/lib/polar";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const checkoutRequestSchema = z.object({
  plan: z.enum(["course", "monthly", "lifetime"]),
  courseId: z.string().trim().min(1).optional(),
  courseSlug: z.string().trim().min(1).optional(),
  returnPath: z.string().trim().optional(),
});

export async function POST(request: Request) {
  try {
    const profile = await getAuthenticatedProfile();
    if (!profile) {
      return NextResponse.json(
        { error: "Sign in to continue to checkout." },
        { status: 401 }
      );
    }

    const limit = checkRateLimit({
      key: `checkout:${profile.id}:${getClientIp(request)}`,
      limit: 12,
      windowMs: 60_000,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many checkout requests. Please wait a moment and try again." },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSeconds) },
        }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = checkoutRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid checkout request payload." },
        { status: 400 }
      );
    }

    const { plan, courseId, courseSlug, returnPath } = parsed.data;

    if (!isPolarConfigured()) {
      return NextResponse.json(
        {
          error:
            "Polar checkout is not configured yet. Add POLAR_ACCESS_TOKEN and your Polar product IDs to .env.",
          code: "BILLING_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    let resolvedCourse:
      | {
          id: string;
          slug: string;
          title: string;
          status: "draft" | "published" | "archived";
          polarProductId: string | null;
        }
      | undefined;

    if (plan === "course" || courseId || courseSlug) {
      if (courseId && isUuid(courseId)) {
        resolvedCourse = await db.query.courses.findFirst({
          where: eq(courses.id, courseId),
          columns: {
            id: true,
            slug: true,
            title: true,
            status: true,
            polarProductId: true,
          },
        });
      } else if (courseSlug) {
        resolvedCourse = await db.query.courses.findFirst({
          where: eq(courses.slug, courseSlug),
          columns: {
            id: true,
            slug: true,
            title: true,
            status: true,
            polarProductId: true,
          },
        });
      }
    }

    if (plan === "course") {
      if (!resolvedCourse || resolvedCourse.status !== "published") {
        return NextResponse.json(
          { error: "This course is not available for purchase." },
          { status: 404 }
        );
      }
      if (!resolvedCourse.polarProductId) {
        return NextResponse.json(
          {
            error:
              "This course is not linked to a Polar product yet. Add its Polar Product ID in Admin.",
          },
          { status: 503 }
        );
      }
    }

    const userEntitlements = await db.query.entitlements.findMany({
      where: eq(entitlements.userId, profile.id),
      columns: {
        type: true,
        status: true,
        courseId: true,
        currentPeriodEnd: true,
      },
    });

    const duplicateReason = getDuplicatePurchaseReason({
      plan,
      courseId: resolvedCourse?.id ?? null,
      entitlements: userEntitlements,
    });

    if (duplicateReason) {
      return NextResponse.json({ error: duplicateReason }, { status: 409 });
    }

    let polarProductId = "";
    if (plan === "monthly") {
      polarProductId = getPolarMonthlyProductId();
      if (!polarProductId) {
        return NextResponse.json(
          {
            error:
              "POLAR_MONTHLY_PRODUCT_ID is not configured in .env yet.",
          },
          { status: 503 }
        );
      }
    } else if (plan === "lifetime") {
      polarProductId = getPolarLifetimeProductId();
      if (!polarProductId) {
        return NextResponse.json(
          {
            error:
              "POLAR_LIFETIME_PRODUCT_ID is not configured in .env yet.",
          },
          { status: 503 }
        );
      }
    } else if (resolvedCourse?.polarProductId) {
      polarProductId = resolvedCourse.polarProductId;
    }

    const appUrl = getAppUrl();
    const successParams = new URLSearchParams({ plan });
    if (resolvedCourse?.slug) {
      successParams.set("course", resolvedCourse.slug);
    }
    const successUrl = `${appUrl}/checkout/success?checkout_id={CHECKOUT_ID}&${successParams.toString()}`;

    const safeReturnPath =
      returnPath && returnPath.startsWith("/") && !returnPath.startsWith("//")
        ? returnPath
        : resolvedCourse?.slug
          ? `/courses/${resolvedCourse.slug}`
          : "/courses";

    const metadata: Record<string, string> = {
      userId: profile.id,
      plan,
    };
    if (resolvedCourse?.id) {
      metadata.courseId = resolvedCourse.id;
      metadata.courseSlug = resolvedCourse.slug;
    }

    const polar = getPolarClient();
    const checkout = await polar.checkouts.create({
      products: [polarProductId],
      external_customer_id: profile.id,
      customer_email: profile.email,
      customer_name: profile.displayName,
      success_url: successUrl,
      return_url: `${appUrl}${safeReturnPath}`,
      metadata,
    });

    return NextResponse.json({ url: checkout.url, checkoutId: checkout.id });
  } catch (error) {
    Sentry.captureException(error, {
      tags: { area: "polar_checkout" },
    });
    console.error("POST /api/polar/checkout failed:", error);
    return NextResponse.json(
      { error: "Could not start checkout session. Please try again." },
      { status: 500 }
    );
  }
}
