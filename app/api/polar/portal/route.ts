import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userProfiles } from "@/db/schema";
import { getAuthenticatedProfile } from "@/lib/auth/server";
import { getAppUrl, getPolarClient, isPolarConfigured } from "@/lib/polar";

export async function POST() {
  try {
    const profile = await getAuthenticatedProfile();
    if (!profile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isPolarConfigured()) {
      return NextResponse.json(
        {
          error:
            "Billing portal is not connected yet. Configure POLAR_ACCESS_TOKEN in .env to enable Polar Customer Portal.",
          code: "BILLING_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const polar = getPolarClient();
    let polarCustomerId = profile.polarCustomerId;

    if (!polarCustomerId) {
      try {
        const customer = await polar.customers.getExternal(profile.id);
        if (customer?.id) {
          polarCustomerId = customer.id;
          await db
            .update(userProfiles)
            .set({ polarCustomerId, updatedAt: new Date() })
            .where(eq(userProfiles.id, profile.id))
            .catch(() => {});
        }
      } catch {
        return NextResponse.json(
          {
            error:
              "No billing history yet. Once you purchase a course or plan, your invoices and subscription settings will appear here.",
            code: "NO_BILLING_HISTORY",
          },
          { status: 404 }
        );
      }
    }

    if (!polarCustomerId) {
      return NextResponse.json(
        {
          error: "No billing history yet.",
          code: "NO_BILLING_HISTORY",
        },
        { status: 404 }
      );
    }

    const session = await polar.customerSessions.create({
      customer_id: polarCustomerId,
      return_url: `${getAppUrl()}/account`,
    });

    return NextResponse.json({ url: session.customer_portal_url });
  } catch (error) {
    Sentry.captureException(error, {
      tags: { area: "polar_portal" },
    });
    console.error("POST /api/polar/portal failed:", error);
    return NextResponse.json(
      { error: "Could not open the billing portal. Please try again." },
      { status: 500 }
    );
  }
}
