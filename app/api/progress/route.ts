import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { courses, lessonProgress, lessons } from "@/db/schema";
import { getAuthenticatedProfile } from "@/lib/auth/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const progressRequestSchema = z.object({
  courseSlug: z.string().trim().min(1),
  lessonSlug: z.string().trim().min(1),
  watchedSeconds: z.number().finite().optional(),
  completed: z.boolean().optional(),
  toggleComplete: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const profile = await getAuthenticatedProfile();
    if (!profile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rate = checkRateLimit({
      key: `progress:${profile.id}:${getClientIp(request)}`,
      limit: 60,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many progress updates. Slow down." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const parsed = progressRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "courseSlug and lessonSlug are required strings, with valid optional progress fields",
        },
        { status: 400 }
      );
    }

    const body = parsed.data;
    const hasWatchedSeconds = body.watchedSeconds !== undefined;
    const hasExplicitCompleted = body.completed !== undefined;
    const shouldToggleComplete =
      body.toggleComplete === true && !hasExplicitCompleted;

    if (!hasWatchedSeconds && !hasExplicitCompleted && !shouldToggleComplete) {
      return NextResponse.json(
        {
          error:
            "At least one progress field (watchedSeconds, completed, or toggleComplete) is required",
        },
        { status: 400 }
      );
    }

    const course = await db.query.courses.findFirst({
      where: eq(courses.slug, body.courseSlug),
    });
    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    const lesson = await db.query.lessons.findFirst({
      where: and(
        eq(lessons.courseId, course.id),
        eq(lessons.slug, body.lessonSlug)
      ),
    });
    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
    }

    const now = new Date();
    const sanitizedWatched = hasWatchedSeconds
      ? Math.max(0, Math.round(body.watchedSeconds!))
      : 0;

    const initialCompletedAt = hasExplicitCompleted
      ? body.completed
        ? now
        : null
      : shouldToggleComplete
        ? now
        : null;

    // Only update fields explicitly requested by this call so concurrent
    // playback updates and completion updates never overwrite each other.
    // Compute completion toggles atomically in SQL from the stored row.
    const conflictUpdate: {
      lastWatchedAt: Date;
      watchedSeconds?: number;
      completedAt?: Date | null | ReturnType<typeof sql>;
    } = {
      lastWatchedAt: now,
    };

    if (hasWatchedSeconds) {
      conflictUpdate.watchedSeconds = sanitizedWatched;
    }

    if (hasExplicitCompleted) {
      conflictUpdate.completedAt = body.completed ? now : null;
    } else if (shouldToggleComplete) {
      conflictUpdate.completedAt = sql`CASE WHEN ${lessonProgress.completedAt} IS NULL THEN ${now.toISOString()}::timestamptz ELSE NULL END`;
    }

    const [saved] = await db
      .insert(lessonProgress)
      .values({
        userId: profile.id,
        lessonId: lesson.id,
        courseId: course.id,
        watchedSeconds: sanitizedWatched,
        completedAt: initialCompletedAt,
        lastWatchedAt: now,
      })
      .onConflictDoUpdate({
        target: [lessonProgress.userId, lessonProgress.lessonId],
        set: conflictUpdate,
      })
      .returning({
        completedAt: lessonProgress.completedAt,
        watchedSeconds: lessonProgress.watchedSeconds,
      });

    return NextResponse.json({
      ok: true,
      completed: saved.completedAt !== null,
      watchedSeconds: saved.watchedSeconds,
    });
  } catch (error) {
    console.error("POST /api/progress failed:", error);
    return NextResponse.json(
      { error: "Failed to save progress" },
      { status: 500 }
    );
  }
}
