import { createNeonAuth, type NeonAuth } from "@neon/auth/next/server";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { userProfiles, type UserProfile } from "@/db/schema";

function createAuthInstance(): NeonAuth {
  const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim();
  const secret = process.env.NEON_AUTH_COOKIE_SECRET?.trim();

  if (!baseUrl) {
    throw new Error(
      "NEON_AUTH_BASE_URL is not defined. Check your .env file or hosting environment variables."
    );
  }
  if (!secret) {
    throw new Error(
      "NEON_AUTH_COOKIE_SECRET is not defined. Check your .env file or hosting environment variables."
    );
  }

  return createNeonAuth({
    baseUrl,
    cookies: {
      secret,
    },
  });
}

const globalForAuth = globalThis as unknown as {
  __coursePlatformAuth?: NeonAuth;
};

export function getAuth(): NeonAuth {
  if (!globalForAuth.__coursePlatformAuth) {
    globalForAuth.__coursePlatformAuth = createAuthInstance();
  }
  return globalForAuth.__coursePlatformAuth;
}

type AuthHandler = ReturnType<NeonAuth["handler"]>;
type AuthMiddlewareConfig = Parameters<NeonAuth["middleware"]>[0];
type AuthMiddleware = ReturnType<NeonAuth["middleware"]>;

function createLazyHandler(): AuthHandler {
  let cached: AuthHandler | null = null;
  const resolveHandler = (): AuthHandler => {
    if (!cached) {
      cached = getAuth().handler();
    }
    return cached;
  };

  return {
    GET: (request, context) => resolveHandler().GET(request, context),
    POST: (request, context) => resolveHandler().POST(request, context),
    PUT: (request, context) => resolveHandler().PUT(request, context),
    DELETE: (request, context) => resolveHandler().DELETE(request, context),
    PATCH: (request, context) => resolveHandler().PATCH(request, context),
  };
}

function createLazyMiddleware(
  middlewareConfig?: AuthMiddlewareConfig
): AuthMiddleware {
  let cached: AuthMiddleware | null = null;
  return (request) => {
    if (!cached) {
      cached = getAuth().middleware(middlewareConfig);
    }
    return cached(request);
  };
}

export const auth: NeonAuth = new Proxy({} as NeonAuth, {
  get(_target, prop) {
    if (prop === "handler") {
      return createLazyHandler;
    }
    if (prop === "middleware") {
      return createLazyMiddleware;
    }
    const instance = getAuth();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

/**
 * Returns the authenticated Neon Auth user synced with `public.user_profiles`.
 * Lazily creates the profile row on first sign-in/sign-up so new users
 * immediately exist in Postgres for entitlements and progress tracking.
 */
export async function getAuthenticatedProfile(): Promise<UserProfile | null> {
  // Touch request cookies before lazily initializing Neon Auth so Next.js
  // Cache Components pauses prerendering at the surrounding <Suspense>
  // boundary even when auth env vars are not injected at build time.
  await cookies();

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
