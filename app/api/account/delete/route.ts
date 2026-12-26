import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { entitlements, userProfiles } from "@/db/schema";
import { auth } from "@/lib/auth/server";

const SESSION_COOKIES_TO_CLEAR = [
  "__Secure-neon-auth.session_token",
  "__Secure-neon-auth.local.session_data",
] as const;

function clearAuthCookies(response: NextResponse) {
  for (const name of SESSION_COOKIES_TO_CLEAR) {
    response.cookies.set(name, "", {
      path: "/",
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      maxAge: 0,
    });
  }
}

async function cancelPolarSubscription(
  polarSubscriptionId: string,
  accessToken: string
): Promise<{ ok: true } | { ok: false; status: number; message: string }> {
  const apiBase =
    process.env.POLAR_ENVIRONMENT === "production"
      ? "https://api.polar.sh"
      : "https://sandbox-api.polar.sh";

  try {
    const res = await fetch(
      `${apiBase}/v1/subscriptions/${encodeURIComponent(polarSubscriptionId)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(10_000),
      }
    );

    if (res.ok || res.status === 404) {
      return { ok: true };
    }

    const detail = await res.text().catch(() => "");
    return {
      ok: false,
      status: res.status,
      message: detail || `Polar responded with HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      message:
        err instanceof Error ? err.message : "Failed to reach Polar billing API",
    };
  }
}

export async function DELETE(request: Request) {
  try {
    let password: string | undefined;
    const rawBody = await request.text().catch(() => "");
    if (rawBody.trim().length > 0) {
      try {
        const parsed = JSON.parse(rawBody) as { password?: unknown };
        if (typeof parsed.password === "string" && parsed.password.length > 0) {
          password = parsed.password;
        }
      } catch {
        return NextResponse.json(
          { error: "Invalid request payload." },
          { status: 400 }
        );
      }
    }

    // Bypass cached session cookie so revoked/deleted identities cannot pass
    const { data: session } = await auth.getSession({
      query: { disableCookieCache: "true" },
    });
    const authUser = session?.user;
    if (!authUser?.id || !authUser.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await db.query.userProfiles.findFirst({
      where: eq(userProfiles.id, authUser.id),
    });

    const normalizedEmail = authUser.email.trim().toLowerCase();
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminUserId = process.env.ADMIN_USER_ID?.trim();
    const isAdminAccount =
      profile?.role === "admin" ||
      Boolean(adminUserId && authUser.id === adminUserId) ||
      Boolean(
        authUser.emailVerified === true &&
          adminEmail &&
          normalizedEmail === adminEmail
      );

    if (isAdminAccount) {
      return NextResponse.json(
        { error: "Admin accounts cannot be deleted from self-serve settings." },
        { status: 403 }
      );
    }

    const now = new Date();

    // 1. Cancel any active external monthly subscription BEFORE removing identity or local data.
    //    On failure (or if billing cancellation is not configured), preserve account & subscription state.
    const userEntitlements = await db.query.entitlements.findMany({
      where: and(
        eq(entitlements.userId, authUser.id),
        eq(entitlements.type, "monthly")
      ),
    });

    const activeMonthlySubs = userEntitlements.filter(
      (ent) =>
        (ent.status === "active" || ent.status === "canceled_at_period_end") &&
        (!ent.currentPeriodEnd || ent.currentPeriodEnd > now)
    );

    if (activeMonthlySubs.length > 0) {
      const polarToken = process.env.POLAR_ACCESS_TOKEN?.trim();
      if (!polarToken) {
        return NextResponse.json(
          {
            error:
              "Automated monthly subscription cancellation is not yet connected. Cancel your monthly subscription or contact support before deleting your account so you are not billed again.",
          },
          { status: 503 }
        );
      }

      for (const sub of activeMonthlySubs) {
        if (!sub.polarSubscriptionId) {
          return NextResponse.json(
            {
              error:
                "Your active monthly subscription could not be matched to a billing provider subscription ID. Your account and subscription were preserved; please contact support.",
            },
            { status: 409 }
          );
        }

        const cancellation = await cancelPolarSubscription(
          sub.polarSubscriptionId,
          polarToken
        );
        if (!cancellation.ok) {
          Sentry.captureMessage("Polar subscription cancellation failed during account deletion", {
            level: "error",
            tags: {
              area: "account_deletion_polar",
              httpStatus: String(cancellation.status),
            },
          });
          console.error(
            "Failed to cancel Polar subscription before account deletion:",
            {
              entitlementId: sub.id,
              status: cancellation.status,
              message: cancellation.message,
            }
          );
          return NextResponse.json(
            {
              error:
                "Could not cancel your active monthly subscription with our billing provider. Your account and subscription have been preserved so you can retry safely.",
            },
            { status: 502 }
          );
        }
      }
    }

    // 2. Remove the Neon Auth identity and invalidate all its sessions so
    //    getAuthenticatedProfile() cannot recreate the deleted profile.
    const { data: deletedAuth, error: authDeleteError } = await auth.deleteUser(
      password ? { password } : undefined
    );

    if (authDeleteError) {
      const status =
        typeof authDeleteError.status === "number" &&
        authDeleteError.status >= 400 &&
        authDeleteError.status < 600
          ? authDeleteError.status
          : 502;
      const isFreshnessError =
        authDeleteError.code === "SESSION_EXPIRED" ||
        /fresh|session/i.test(authDeleteError.message ?? "");

      return NextResponse.json(
        {
          error: isFreshnessError
            ? "For security, enter your current password or sign in again before deleting your account."
            : authDeleteError.message ||
              "Could not delete your authentication identity. Your account was preserved.",
          code: authDeleteError.code,
        },
        { status }
      );
    }

    if (
      !deletedAuth?.success ||
      deletedAuth.message === "Verification email sent"
    ) {
      return NextResponse.json(
        {
          error:
            deletedAuth?.message === "Verification email sent"
              ? "Please verify account deletion via the confirmation email sent to your inbox."
              : "Authentication identity deletion did not complete. Your account was preserved.",
        },
        { status: 409 }
      );
    }

    // 3. Atomically detach entitlements (preserving anonymized audit rows) and delete user_profiles
    //    (which cascades lesson_progress) via Drizzle neon-http atomic batch transaction.
    try {
      const cancelledSubIds = activeMonthlySubs.map((s) => s.id);
      if (cancelledSubIds.length > 0) {
        await db.batch([
          db
            .update(entitlements)
            .set({
              status: "revoked",
              revokedAt: now,
              userId: null,
              updatedAt: now,
            })
            .where(
              and(
                eq(entitlements.userId, authUser.id),
                inArray(entitlements.id, cancelledSubIds)
              )
            ),
          db
            .update(entitlements)
            .set({ userId: null, updatedAt: now })
            .where(eq(entitlements.userId, authUser.id)),
          db.delete(userProfiles).where(eq(userProfiles.id, authUser.id)),
        ]);
      } else {
        await db.batch([
          db
            .update(entitlements)
            .set({ userId: null, updatedAt: now })
            .where(eq(entitlements.userId, authUser.id)),
          db.delete(userProfiles).where(eq(userProfiles.id, authUser.id)),
        ]);
      }
    } catch (dbError) {
      console.error(
        "Atomic local profile deletion failed after Neon Auth deletion:",
        dbError
      );
      const partialRes = NextResponse.json(
        {
          error:
            "Your login identity was removed, but clearing local profile data failed. Please contact support to complete cleanup.",
          authDeleted: true,
        },
        { status: 500 }
      );
      clearAuthCookies(partialRes);
      return partialRes;
    }

    const response = NextResponse.json({ ok: true });
    clearAuthCookies(response);
    return response;
  } catch (error) {
    console.error("DELETE /api/account/delete failed:", error);
    return NextResponse.json(
      { error: "Failed to delete account data" },
      { status: 500 }
    );
  }
}
