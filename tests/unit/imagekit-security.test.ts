import { describe, expect, it } from "vitest";
import { isAllowedLessonMediaUrl } from "@/lib/imagekit";
import { checkRateLimit } from "@/lib/rate-limit";

describe("ImageKit signing-oracle protection", () => {
  const endpoint = "https://ik.imagekit.io/meridian_demo";
  const lessonVideoPath = "/private/videos/course-1/lesson-1/master.mp4";

  it("allows the exact lesson video URL and HLS manifest/segments under it", () => {
    expect(
      isAllowedLessonMediaUrl({
        requestedUrl: `${endpoint}${lessonVideoPath}`,
        lessonVideoPath,
        urlEndpoint: endpoint,
      })
    ).toBe(true);

    expect(
      isAllowedLessonMediaUrl({
        requestedUrl: `${endpoint}${lessonVideoPath}/ik-master.m3u8?tr=sr-360_480_720_1080`,
        lessonVideoPath,
        urlEndpoint: endpoint,
      })
    ).toBe(true);
  });

  it("rejects other lessons' videos, path traversal, and foreign hosts", () => {
    expect(
      isAllowedLessonMediaUrl({
        requestedUrl: `${endpoint}/private/videos/course-1/lesson-2/master.mp4`,
        lessonVideoPath,
        urlEndpoint: endpoint,
      })
    ).toBe(false);

    expect(
      isAllowedLessonMediaUrl({
        requestedUrl: `${endpoint}${lessonVideoPath}/../lesson-2/master.mp4`,
        lessonVideoPath,
        urlEndpoint: endpoint,
      })
    ).toBe(false);

    expect(
      isAllowedLessonMediaUrl({
        requestedUrl: `https://evil.example.com/meridian_demo${lessonVideoPath}`,
        lessonVideoPath,
        urlEndpoint: endpoint,
      })
    ).toBe(false);

    expect(
      isAllowedLessonMediaUrl({
        requestedUrl: `${endpoint}${lessonVideoPath}.other.mp4`,
        lessonVideoPath,
        urlEndpoint: endpoint,
      })
    ).toBe(false);
  });
});

describe("in-memory rate limiter", () => {
  it("enforces request caps and resets after the window expires", () => {
    const start = 1_700_000_000_000;
    const key = `test-bucket-${Math.random()}`;

    expect(checkRateLimit({ key, limit: 2, windowMs: 10_000, now: start }).allowed).toBe(true);
    expect(checkRateLimit({ key, limit: 2, windowMs: 10_000, now: start + 100 }).allowed).toBe(true);

    const blocked = checkRateLimit({ key, limit: 2, windowMs: 10_000, now: start + 200 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    expect(
      checkRateLimit({ key, limit: 2, windowMs: 10_000, now: start + 10_001 }).allowed
    ).toBe(true);
  });
});
