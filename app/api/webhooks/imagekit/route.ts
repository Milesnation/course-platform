import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, lessons } from "@/db/schema";
import { invalidateCourseCatalogCache } from "@/lib/cache-invalidation";
import { extractImageKitRelativePath } from "@/lib/imagekit";

function verifyImageKitSignature(
  rawBody: string,
  signatureHeader: string,
  secret: string
): boolean {
  if (!signatureHeader || !secret) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const expectedBase64 = createHmac("sha256", secret)
    .update(rawBody)
    .digest("base64");

  const candidates = signatureHeader
    .split(/[,\s]+/)
    .map((part) => part.replace(/^(sha256=|v1,)/i, "").trim())
    .filter(Boolean);

  for (const candidate of candidates) {
    for (const target of [expected, expectedBase64]) {
      const a = Buffer.from(candidate);
      const b = Buffer.from(target);
      if (a.length === b.length && timingSafeEqual(a, b)) {
        return true;
      }
    }
  }
  return false;
}

export async function POST(request: Request) {
  const secret = process.env.IMAGEKIT_WEBHOOK_SECRET?.trim() ?? "";
  if (!secret) {
    return NextResponse.json(
      { error: "IMAGEKIT_WEBHOOK_SECRET is not configured." },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const sigHeader =
    request.headers.get("webhook-signature") ??
    request.headers.get("x-imagekit-signature") ??
    "";

  if (!verifyImageKitSignature(rawBody, sigHeader, secret)) {
    return NextResponse.json(
      { error: "Invalid ImageKit webhook signature." },
      { status: 403 }
    );
  }

  let payload: {
    type?: string;
    data?: {
      filePath?: string;
      url?: string;
      status?: string;
    };
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const eventType = (payload.type ?? "").toLowerCase();
  const rawPath = payload.data?.filePath ?? payload.data?.url ?? null;
  const relativePath = extractImageKitRelativePath(rawPath);

  if (!relativePath) {
    return NextResponse.json({ received: true, ignored: true });
  }

  let nextStatus: "ready" | "failed" | null = null;
  if (
    eventType.includes("completed") ||
    eventType.includes("ready") ||
    eventType.includes("succeeded") ||
    payload.data?.status === "ready"
  ) {
    nextStatus = "ready";
  } else if (
    eventType.includes("failed") ||
    eventType.includes("error") ||
    payload.data?.status === "failed"
  ) {
    nextStatus = "failed";
  }

  if (!nextStatus) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const now = new Date();
  const [updatedLessons, updatedCourses] = await Promise.all([
    db
      .update(lessons)
      .set({ videoStatus: nextStatus, updatedAt: now })
      .where(eq(lessons.videoPath, relativePath))
      .returning({ id: lessons.id }),
    db
      .update(courses)
      .set({ previewVideoStatus: nextStatus, updatedAt: now })
      .where(eq(courses.previewVideoPath, relativePath))
      .returning({ id: courses.id, slug: courses.slug }),
  ]);

  if (updatedLessons.length > 0 || updatedCourses.length > 0) {
    invalidateCourseCatalogCache(updatedCourses[0]?.slug);
  }

  return NextResponse.json({
    received: true,
    updatedLessons: updatedLessons.length,
    updatedCourses: updatedCourses.length,
    status: nextStatus,
  });
}
