import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { entitlements } from "@/db/schema";
import { getAuthenticatedProfile } from "@/lib/auth/server";

const VALID_PLANS = new Set(["lifetime", "monthly", "course"]);

export async function GET(request: Request) {
  const url = new URL(request.url);
  const plan = url.searchParams.get("plan") ?? "";
  const courseSlug = url.searchParams.get("course")?.trim() || null;

  try {

    if (!VALID_PLANS.has(plan)) {
      return NextResponse.json(
        { verified: false, error: "Invalid plan parameter." },
        { status: 400 }
      );
    }

    if (plan === "course" && !courseSlug) {
      return NextResponse.json(
        { verified: false, error: "Course parameter is required." },
        { status: 400 }
      );
    }

    const billingConfigured = Boolean(
      process.env.POLAR_ACCESS_TOKEN?.trim() &&
        process.env.POLAR_WEBHOOK_SECRET?.trim()
    );

    const profile = await getAuthenticatedProfile();
    if (!profile) {
      return NextResponse.json(
        { verified: false, billingConfigured, reason: "unauthenticated" },
        { status: 401 }
      );
    }

    const userEntitlements = await db.query.entitlements.findMany({
      where: eq(entitlements.userId, profile.id),
      with: { course: { columns: { slug: true } } },
    });

    const now = new Date();
    const hasLifetime = userEntitlements.some(
      (e) => e.type === "lifetime" && e.status === "active"
    );
    const hasMonthly = userEntitlements.some(
      (e) =>
        e.type === "monthly" &&
        (e.status === "active" || e.status === "canceled_at_period_end") &&
        (!e.currentPeriodEnd || e.currentPeriodEnd > now)
    );
    const ownsRequestedCourse = Boolean(
      courseSlug &&
        userEntitlements.some(
          (e) =>
            e.type === "course" &&
            e.status === "active" &&
            e.course?.slug === courseSlug
        )
    );

    let verified = false;
    if (plan === "lifetime") {
      verified = hasLifetime;
    } else if (plan === "monthly") {
      verified = hasMonthly || hasLifetime;
    } else if (plan === "course") {
      verified = ownsRequestedCourse || hasMonthly || hasLifetime;
    }

    return NextResponse.json({
      verified,
      billingConfigured,
      plan,
      courseSlug,
    });
  } catch (error) {
    unstable_rethrow(error);
    console.error("GET /api/entitlements/status failed:", error);
    return NextResponse.json(
      { verified: false, error: "Failed to verify purchase status." },
      { status: 500 }
    );
  }
}
