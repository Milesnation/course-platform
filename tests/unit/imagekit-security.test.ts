import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildLessonHlsManifestUrl,
  buildLessonVideoBaseUrl,
  createImageKitUploadAuth,
  createSignedImageKitUrl,
  extractImageKitId,
  HLS_STREAMING_RESOLUTIONS,
  ImageKitUploadValidationError,
  isAllowedLessonAttachmentPath,
  isAllowedLessonMediaUrl,
  isAllowedLessonVideoPath,
  resolveAllowedLessonMediaPath,
  resolveUploadPolicy,
} from "@/lib/imagekit";
import { checkRateLimit } from "@/lib/rate-limit";

describe("ImageKit signing-oracle protection", () => {
  const endpoint = "https://ik.imagekit.io/meridian_demo";
  const lessonVideoPath = "/private/videos/course-1/lesson-1/master.mp4";

  it("allows the exact lesson video URL and HLS manifest/segments under it", () => {
    const exactUrl = `${endpoint}${lessonVideoPath}`;
    const manifestUrl = `${endpoint}${lessonVideoPath}/ik-master.m3u8?tr=sr-360_480_720_1080`;

    expect(
      isAllowedLessonMediaUrl({
        requestedUrl: exactUrl,
        lessonVideoPath,
        urlEndpoint: endpoint,
      })
    ).toBe(true);
    expect(
      resolveAllowedLessonMediaPath({
        requestedUrl: exactUrl,
        lessonVideoPath,
        urlEndpoint: endpoint,
      })
    ).toBe(lessonVideoPath);

    expect(
      isAllowedLessonMediaUrl({
        requestedUrl: manifestUrl,
        lessonVideoPath,
        urlEndpoint: endpoint,
      })
    ).toBe(true);
    expect(
      resolveAllowedLessonMediaPath({
        requestedUrl: manifestUrl,
        lessonVideoPath,
        urlEndpoint: endpoint,
      })
    ).toBe(`${lessonVideoPath}/ik-master.m3u8?tr=sr-360_480_720_1080`);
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

  it("rejects percent-encoded %2e%2e traversal segments and traversal that stays under the lesson prefix after URL normalization", () => {
    const encodedEscapeUrl = `${endpoint}${lessonVideoPath}/%2e%2e/lesson-2/master.mp4`;
    const encodedUpperUrl = `${endpoint}${lessonVideoPath}/subdir/%2E%2E/ik-master.m3u8`;
    const inPrefixTraversalUrl = `${endpoint}${lessonVideoPath}/subdir/../ik-master.m3u8`;

    // Sanity check: WHATWG URL normalization resolves inPrefixTraversalUrl back under the lesson prefix,
    // so rejection must come from the explicit traversal guard rather than prefix matching alone.
    expect(new URL(inPrefixTraversalUrl).pathname).toBe(
      `/meridian_demo${lessonVideoPath}/ik-master.m3u8`
    );

    for (const requestedUrl of [
      encodedEscapeUrl,
      encodedUpperUrl,
      inPrefixTraversalUrl,
    ]) {
      expect(
        isAllowedLessonMediaUrl({
          requestedUrl,
          lessonVideoPath,
          urlEndpoint: endpoint,
        })
      ).toBe(false);
      expect(
        resolveAllowedLessonMediaPath({
          requestedUrl,
          lessonVideoPath,
          urlEndpoint: endpoint,
        })
      ).toBeNull();
    }
  });
});

describe("ImageKit upload policies and path validation", () => {
  const courseId = "11111111-1111-4111-8111-111111111111";
  const lessonId = "22222222-2222-4222-8222-222222222222";
  const otherLessonId = "33333333-3333-4333-8333-333333333333";

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("throws ImageKitUploadValidationError for invalid courseId or lessonId", () => {
    expect(() =>
      resolveUploadPolicy({ intent: "lesson_video", courseId: "bad", lessonId })
    ).toThrow(ImageKitUploadValidationError);

    expect(() =>
      resolveUploadPolicy({ intent: "attachment", courseId, lessonId: "bad" })
    ).toThrow(ImageKitUploadValidationError);
  });

  it("includes policy.accept in createImageKitUploadAuth output", () => {
    vi.stubEnv("NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY", "public_test_key");
    vi.stubEnv(
      "NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT",
      "https://ik.imagekit.io/meridian_demo"
    );
    vi.stubEnv("IMAGEKIT_PRIVATE_KEY", "private_test_key");

    const policy = resolveUploadPolicy({
      intent: "attachment",
      courseId,
      lessonId,
    });
    const auth = createImageKitUploadAuth({
      intent: "attachment",
      courseId,
      lessonId,
    });

    expect(auth.accept).toBe(policy.accept);
    expect(auth.folder).toBe(policy.folder);
    expect(auth.isPrivateFile).toBe(true);
    expect(auth.maxFileSizeBytes).toBe(policy.maxFileSizeBytes);
  });

  it("validates lesson video and attachment prefixes strictly", () => {
    expect(
      isAllowedLessonVideoPath(
        `/private/videos/${courseId}/${lessonId}/master.mp4`,
        courseId,
        lessonId
      )
    ).toBe(true);
    expect(
      isAllowedLessonVideoPath(
        `/private/videos/${courseId}/${otherLessonId}/master.mp4`,
        courseId,
        lessonId
      )
    ).toBe(false);
    expect(
      isAllowedLessonVideoPath(
        `/private/videos/${courseId}/${lessonId}/../${otherLessonId}/master.mp4`,
        courseId,
        lessonId
      )
    ).toBe(false);

    expect(
      isAllowedLessonAttachmentPath(
        `/private/attachments/${courseId}/${lessonId}/slides.pdf`,
        courseId,
        lessonId
      )
    ).toBe(true);
    expect(
      isAllowedLessonAttachmentPath(
        `/private/videos/${courseId}/${lessonId}/master.mp4`,
        courseId,
        lessonId
      )
    ).toBe(false);
    expect(
      isAllowedLessonAttachmentPath(
        `/private/attachments/${courseId}/${lessonId}/%2e%2e/secret.pdf`,
        courseId,
        lessonId
      )
    ).toBe(false);
  });

  it("builds HLS manifest URLs and signs HLS query strings without percent-encoding '?'", () => {
    vi.stubEnv("NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY", "public_test_key");
    vi.stubEnv(
      "NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT",
      "https://ik.imagekit.io/meridian_demo"
    );
    vi.stubEnv("IMAGEKIT_PRIVATE_KEY", "private_test_key");

    const lessonVideoPath = `/private/videos/${courseId}/${lessonId}/lesson.mp4`;
    const baseUrl = buildLessonVideoBaseUrl(lessonVideoPath);
    const manifestUrl = buildLessonHlsManifestUrl(lessonVideoPath);

    expect(extractImageKitId("https://ik.imagekit.io/meridian_demo")).toBe(
      "meridian_demo"
    );
    expect(baseUrl).toBe(
      `https://ik.imagekit.io/meridian_demo${lessonVideoPath}`
    );
    expect(manifestUrl).toBe(
      `https://ik.imagekit.io/meridian_demo${lessonVideoPath}/ik-master.m3u8?tr=${HLS_STREAMING_RESOLUTIONS}`
    );
    expect(
      isAllowedLessonMediaUrl({
        requestedUrl: `${baseUrl}/ik-seek-thumbnail-track.vtt`,
        lessonVideoPath,
        urlEndpoint: "https://ik.imagekit.io/meridian_demo",
      })
    ).toBe(true);
    expect(
      isAllowedLessonMediaUrl({
        requestedUrl: `${baseUrl}/ik-thumbnail.jpg`,
        lessonVideoPath,
        urlEndpoint: "https://ik.imagekit.io/meridian_demo",
      })
    ).toBe(true);
    expect(buildLessonHlsManifestUrl("youtube:Sklc_fQBmcs")).toBeNull();
    expect(buildLessonHlsManifestUrl(null)).toBeNull();

    // Passing query params + stale ik-s/ik-t must preserve `tr` as a real query parameter
    // (never percent-encoding `?` as `%3F`) and replace old signatures cleanly.
    const signedManifest = createSignedImageKitUrl({
      path: `${lessonVideoPath}/ik-master.m3u8?tr=${HLS_STREAMING_RESOLUTIONS}&ik-t=1&ik-s=stale`,
      expiresInSeconds: 300,
    });

    expect(signedManifest).not.toContain("%3F");
    const parsed = new URL(signedManifest);
    expect(parsed.pathname).toBe(
      `/meridian_demo${lessonVideoPath}/ik-master.m3u8`
    );
    expect(parsed.searchParams.get("tr")).toBe(HLS_STREAMING_RESOLUTIONS);
    expect(parsed.searchParams.get("ik-s")).toBeTruthy();
    expect(parsed.searchParams.get("ik-s")).not.toBe("stale");
    expect(parsed.searchParams.get("ik-t")).toBeTruthy();
    expect(parsed.searchParams.getAll("ik-s")).toHaveLength(1);
    expect(parsed.searchParams.getAll("ik-t")).toHaveLength(1);

    const signedAttachment = createSignedImageKitUrl({
      path: `/private/attachments/${courseId}/${lessonId}/guide.pdf`,
      expiresInSeconds: 120,
      attachment: true,
    });
    const parsedAttachment = new URL(signedAttachment);
    expect(parsedAttachment.searchParams.get("ik-attachment")).toBe("true");
    expect(parsedAttachment.searchParams.get("ik-s")).toBeTruthy();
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
