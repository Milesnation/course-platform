import { createNeonAuth } from "@neon/auth/next/server";
import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { userProfiles, type UserProfile } from "@/db/schema";

export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: {
    secret: process.env.NEON_AUTH_COOKIE_SECRET!,
  },
});

/**
 * Returns the authenticated Neon Auth user synced with `public.user_profiles`.
 * Lazily creates the profile row on first sign-in/sign-up so new users
 * immediately exist in Postgres for entitlements and progress tracking.
 */
export async function getAuthenticatedProfile(): Promise<UserProfile | null> {
  const { data: session } = await auth.getSession();
  const authUser = session?.user;
  if (!authUser?.id || !authUser.email) {
    return null;
  }

  const normalizedEmail = authUser.email.trim().toLowerCase();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminUserId = process.env.ADMIN_USER_ID?.trim();
  const hasVerifiedEmail = authUser.emailVerified === true;
  const shouldBeAdmin = Boolean(
    (adminUserId && authUser.id === adminUserId) ||
      (hasVerifiedEmail && adminEmail && normalizedEmail === adminEmail)
  );

  const existing = await db.query.userProfiles.findFirst({
    where: eq(userProfiles.id, authUser.id),
  });

  if (existing) {
    if (shouldBeAdmin && existing.role !== "admin") {
      const [promoted] = await db
        .update(userProfiles)
        .set({ role: "admin", updatedAt: new Date() })
        .where(eq(userProfiles.id, authUser.id))
        .returning();
      return promoted ?? existing;
    }
    return existing;
  }

  const fallbackName =
    authUser.name?.trim() || normalizedEmail.split("@")[0] || "Student";

  const [created] = await db
    .insert(userProfiles)
    .values({
      id: authUser.id,
      email: normalizedEmail,
      displayName: fallbackName,
      avatarUrl: authUser.image ?? null,
      role: shouldBeAdmin ? "admin" : "student",
    })
    .onConflictDoNothing({ target: userProfiles.id })
    .returning();

  if (created) return created;

  const refetched = await db.query.userProfiles.findFirst({
    where: eq(userProfiles.id, authUser.id),
  });
  return refetched ?? null;
}

/**
 * Server-side guard for admin-only pages and Server Actions.
 * Redirects unauthenticated visitors to /sign-in and returns 404 to non-admins.
 */
export async function requireAdmin(): Promise<UserProfile> {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    redirect("/sign-in?redirectTo=/admin/courses");
  }
  if (profile.role !== "admin") {
    notFound();
  }
  return profile;
}
