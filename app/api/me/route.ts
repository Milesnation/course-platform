import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { entitlements, lessonProgress, userProfiles } from "@/db/schema";
import { getAuthenticatedProfile } from "@/lib/auth/server";
import { LEARNING_TOPICS, type TopicId } from "@/lib/catalog-public";

const VALID_TOPIC_IDS = new Set<string>(LEARNING_TOPICS.map((t) => t.id));

export async function GET() {
  try {
    const profile = await getAuthenticatedProfile();
    if (!profile) {
      return NextResponse.json({ user: null });
    }

    const [userEntitlements, progressRows] = await Promise.all([
      db.query.entitlements.findMany({
        where: eq(entitlements.userId, profile.id),
        with: { course: { columns: { slug: true } } },
      }),
      db.query.lessonProgress.findMany({
        where: eq(lessonProgress.userId, profile.id),
        orderBy: [desc(lessonProgress.lastWatchedAt)],
        with: {
          lesson: { columns: { slug: true } },
          course: { columns: { slug: true } },
        },
      }),
    ]);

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
    const ownedCourseSlugs = userEntitlements
      .filter((e) => e.type === "course" && e.status === "active" && e.course)
      .map((e) => e.course!.slug);

    const completedLessonSlugs = progressRows
      .filter((p) => p.completedAt !== null && p.lesson)
      .map((p) => p.lesson!.slug);

    // Distinct watched courses ordered by most recently watched
    const watchedCourseSlugs: string[] = [];
    for (const row of progressRows) {
      const slug = row.course?.slug;
      if (slug && !watchedCourseSlugs.includes(slug)) {
        watchedCourseSlugs.push(slug);
      }
    }

    const recent = progressRows[0];
    const lastWatched =
      recent?.course && recent?.lesson
        ? {
            courseSlug: recent.course.slug,
            lessonSlug: recent.lesson.slug,
            watchedSeconds: recent.watchedSeconds,
          }
        : null;

    const preferredTopics = (profile.preferredTopics ?? []).filter((t) =>
      VALID_TOPIC_IDS.has(t)
    ) as TopicId[];

    const billingEnabled = Boolean(process.env.POLAR_ACCESS_TOKEN?.trim());

    return NextResponse.json({
      user: {
        id: profile.id,
        email: profile.email,
        displayName: profile.displayName,
        avatarUrl: profile.avatarUrl,
        role: profile.role,
      },
      billingEnabled,
      entitlements: {
        hasLifetime,
        hasMonthly,
        ownedCourseSlugs,
      },
      completedLessonSlugs,
      watchedCourseSlugs,
      preferredTopics,
      lastWatched,
    });
  } catch (error) {
    console.error("GET /api/me failed:", error);
    return NextResponse.json(
      { error: "Failed to load account session" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const profile = await getAuthenticatedProfile();
    if (!profile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as {
      displayName?: string;
      preferredTopics?: string[];
    };

    const updates: {
      displayName?: string;
      preferredTopics?: string[];
      updatedAt: Date;
    } = { updatedAt: new Date() };

    if (typeof body.displayName === "string") {
      const nextName = body.displayName.trim();
      if (nextName.length < 2 || nextName.length > 80) {
        return NextResponse.json(
          { error: "Display name must be between 2 and 80 characters." },
          { status: 400 }
        );
      }
      updates.displayName = nextName;
    }

    if (Array.isArray(body.preferredTopics)) {
      const cleaned = Array.from(
        new Set(body.preferredTopics.filter((t) => VALID_TOPIC_IDS.has(t)))
      );
      updates.preferredTopics = cleaned;
    }

    const [updated] = await db
      .update(userProfiles)
      .set(updates)
      .where(eq(userProfiles.id, profile.id))
      .returning();

    return NextResponse.json({
      user: {
        id: updated.id,
        email: updated.email,
        displayName: updated.displayName,
        avatarUrl: updated.avatarUrl,
        role: updated.role,
      },
      preferredTopics: updated.preferredTopics,
    });
  } catch (error) {
    console.error("PATCH /api/me failed:", error);
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
