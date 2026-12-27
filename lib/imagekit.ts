import ImageKit from "@imagekit/nodejs";

export type ImageKitUploadIntent =
  | "thumbnail"
  | "trailer"
  | "lesson_video"
  | "attachment";

export interface ImageKitUploadPolicy {
  folder: string;
  isPrivateFile: boolean;
  maxFileSizeBytes: number;
  accept: string;
}

export class ImageKitUploadValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageKitUploadValidationError";
  }
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function extractRawUrlPathname(rawUrl: string): string | null {
  const match = rawUrl
    .trim()
    .match(/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\/[^/?#\\]*([^?#]*)/);
  return match ? match[1] || "/" : null;
}

function hasPathTraversal(value: string): boolean {
  let current = value;
  for (let i = 0; i < 3; i += 1) {
    if (
      current.includes("..") ||
      current.includes("\\") ||
      current.includes("\0")
    ) {
      return true;
    }
    let decoded: string;
    try {
      decoded = decodeURIComponent(current);
    } catch {
      return true;
    }
    if (decoded === current) break;
    current = decoded;
  }
  return (
    current.includes("..") ||
    current.includes("\\") ||
    current.includes("\0")
  );
}

export function isAllowedLessonVideoPath(
  filePath: string,
  courseId: string,
  lessonId: string
): boolean {
  if (!UUID_REGEX.test(courseId) || !UUID_REGEX.test(lessonId)) return false;
  const expectedPrefix = `/private/videos/${courseId}/${lessonId}/`;
  return (
    filePath.startsWith(expectedPrefix) &&
    filePath.length > expectedPrefix.length &&
    !filePath.includes("?") &&
    !filePath.includes("#") &&
    !hasPathTraversal(filePath)
  );
}

export function isAllowedLessonAttachmentPath(
  filePath: string,
  courseId: string,
  lessonId: string
): boolean {
  if (!UUID_REGEX.test(courseId) || !UUID_REGEX.test(lessonId)) return false;
  const expectedPrefix = `/private/attachments/${courseId}/${lessonId}/`;
  return (
    filePath.startsWith(expectedPrefix) &&
    filePath.length > expectedPrefix.length &&
    !filePath.includes("?") &&
    !filePath.includes("#") &&
    !hasPathTraversal(filePath)
  );
}

export function getImageKitPublicKey(): string {
  return process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY?.trim() ?? "";
}

export function getImageKitUrlEndpoint(): string {
  const raw = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT?.trim() ?? "";
  return raw.replace(/\/+$/, "");
}

export function getImageKitPrivateKey(): string {
  return process.env.IMAGEKIT_PRIVATE_KEY?.trim() ?? "";
}

export function isImageKitConfigured(): boolean {
  return Boolean(
    getImageKitPublicKey() &&
      getImageKitUrlEndpoint() &&
      getImageKitPrivateKey()
  );
}

let cachedClient: ImageKit | null = null;
let cachedPrivateKey = "";

export function getImageKitClient(): ImageKit {
  const privateKey = getImageKitPrivateKey();
  if (!privateKey) {
    throw new Error("IMAGEKIT_PRIVATE_KEY is not configured.");
  }
  if (!cachedClient || cachedPrivateKey !== privateKey) {
    cachedClient = new ImageKit({ privateKey });
    cachedPrivateKey = privateKey;
  }
  return cachedClient;
}

export function resolveUploadPolicy(params: {
  intent: ImageKitUploadIntent;
  courseId?: string;
  lessonId?: string;
}): ImageKitUploadPolicy {
  const { intent, courseId, lessonId } = params;

  switch (intent) {
    case "thumbnail":
      return {
        folder: "/public/thumbnails",
        isPrivateFile: false,
        maxFileSizeBytes: 10 * 1024 * 1024, // 10 MB
        accept: "image/jpeg,image/png,image/webp,image/avif",
      };
    case "trailer":
      return {
        folder: "/public/trailers",
        isPrivateFile: false,
        maxFileSizeBytes: 500 * 1024 * 1024, // 500 MB
        accept: "video/mp4,video/webm,video/quicktime",
      };
    case "lesson_video": {
      if (!courseId || !UUID_REGEX.test(courseId)) {
        throw new ImageKitUploadValidationError(
          "Valid courseId is required for lesson video uploads."
        );
      }
      if (!lessonId || !UUID_REGEX.test(lessonId)) {
        throw new ImageKitUploadValidationError(
          "Valid lessonId is required for lesson video uploads."
        );
      }
      return {
        folder: `/private/videos/${courseId}/${lessonId}`,
        isPrivateFile: true,
        maxFileSizeBytes: 2 * 1024 * 1024 * 1024, // 2 GB
        accept: "video/mp4,video/webm,video/quicktime",
      };
    }
    case "attachment": {
      if (!courseId || !UUID_REGEX.test(courseId)) {
        throw new ImageKitUploadValidationError(
          "Valid courseId is required for attachment uploads."
        );
      }
      if (!lessonId || !UUID_REGEX.test(lessonId)) {
        throw new ImageKitUploadValidationError(
          "Valid lessonId is required for attachment uploads."
        );
      }
      return {
        folder: `/private/attachments/${courseId}/${lessonId}`,
        isPrivateFile: true,
        maxFileSizeBytes: 100 * 1024 * 1024, // 100 MB
        accept:
          ".pdf,.zip,.md,.ts,.tsx,.js,.json,.css,.sql,.txt,.png,.jpg,.webp",
      };
    }
  }
}

export function createImageKitUploadAuth(params: {
  intent: ImageKitUploadIntent;
  courseId?: string;
  lessonId?: string;
}) {
  if (!isImageKitConfigured()) {
    throw new Error(
      "ImageKit is not configured. Set NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY, NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT, and IMAGEKIT_PRIVATE_KEY in .env."
    );
  }

  const policy = resolveUploadPolicy(params);
  const client = getImageKitClient();
  // Expire in 30 minutes (ImageKit requires expire < 1 hour from now)
  const expire = Math.floor(Date.now() / 1000) + 1800;
  const authParams = client.helper.getAuthenticationParameters(
    undefined,
    expire
  );

  return {
    ...authParams,
    publicKey: getImageKitPublicKey(),
    urlEndpoint: getImageKitUrlEndpoint(),
    folder: policy.folder,
    isPrivateFile: policy.isPrivateFile,
    maxFileSizeBytes: policy.maxFileSizeBytes,
    accept: policy.accept,
  };
}

/**
 * Normalizes a stored ImageKit path (`filePath` or full `url`) into a relative
 * ImageKit path starting with `/`, or returns null if it is not an ImageKit asset.
 */
export function extractImageKitRelativePath(
  storedPath: string | null | undefined
): string | null {
  if (!storedPath) return null;
  const trimmed = storedPath.trim();
  if (!trimmed || trimmed.startsWith("youtube:")) return null;

  const endpoint = getImageKitUrlEndpoint();
  if (endpoint && trimmed.startsWith(endpoint)) {
    const rest = trimmed.slice(endpoint.length).split("?")[0];
    return rest.startsWith("/") ? rest : `/${rest}`;
  }

  if (
    trimmed.startsWith("/public/") ||
    trimmed.startsWith("/private/")
  ) {
    return trimmed.split("?")[0];
  }

  return null;
}

/**
 * Resolves a public image/video path (local `/images/...`, external `https://...`,
 * or ImageKit `/public/...`) into a browser-loadable URL.
 */
export function resolvePublicMediaUrl(
  storedPath: string | null | undefined,
  fallback = "/images/course-fullstack.jpg"
): string {
  if (!storedPath) return fallback;
  const trimmed = storedPath.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  if (trimmed.startsWith("/images/") || trimmed.startsWith("/videos/")) {
    return trimmed;
  }
  const endpoint = getImageKitUrlEndpoint();
  if (endpoint && trimmed.startsWith("/")) {
    return `${endpoint}${trimmed}`;
  }
  return fallback;
}

export const HLS_STREAMING_RESOLUTIONS = "sr-360_480_720_1080";

/**
 * Extracts the ImageKit account ID from a URL endpoint such as
 * `https://ik.imagekit.io/your_imagekit_id`.
 */
export function extractImageKitId(urlEndpoint?: string | null): string {
  const raw = (urlEndpoint ?? getImageKitUrlEndpoint()).trim();
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    const firstSegment = parsed.pathname.split("/").filter(Boolean)[0];
    return firstSegment ?? "";
  } catch {
    return "";
  }
}

/**
 * Builds the unsigned base ImageKit video URL (`https://ik.imagekit.io/<id>/private/videos/...`)
 * expected by `@imagekit/video-player`'s `source.src` (which automatically appends HLS/seek-thumbnail
 * paths and signs every resource through `signerFn`).
 */
export function buildLessonVideoBaseUrl(
  lessonVideoPath: string | null | undefined
): string | null {
  const endpoint = getImageKitUrlEndpoint();
  const relativePath = extractImageKitRelativePath(lessonVideoPath);
  if (!endpoint || !relativePath) return null;
  return `${endpoint}${relativePath}`;
}

/**
 * Builds the unsigned base ImageKit HLS master manifest URL for a private lesson video.
 * The client-side HLS player passes this URL (and every variant playlist / segment URL
 * under it) through `POST /api/media/sign-video` before fetching.
 */
export function buildLessonHlsManifestUrl(
  lessonVideoPath: string | null | undefined
): string | null {
  const baseUrl = buildLessonVideoBaseUrl(lessonVideoPath);
  if (!baseUrl) return null;
  return `${baseUrl}/ik-master.m3u8?tr=${HLS_STREAMING_RESOLUTIONS}`;
}

/**
 * Generates a short-lived signed ImageKit URL for private videos, HLS manifests/segments,
 * or downloadable attachments.
 *
 * Splits any query string (e.g. `?tr=sr-360_480_720_1080`) into `queryParameters`
 * rather than embedding `?` in `src` (which `@imagekit/nodejs` would percent-encode),
 * and strips any stale `ik-s` / `ik-t` signature parameters before re-signing.
 */
export function createSignedImageKitUrl(params: {
  path: string;
  expiresInSeconds?: number;
  attachment?: boolean;
}): string {
  const endpoint = getImageKitUrlEndpoint();
  if (!endpoint) {
    throw new Error("NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT is not configured.");
  }

  const rawPath = params.path.startsWith("/") ? params.path : `/${params.path}`;
  const queryIdx = rawPath.indexOf("?");
  const pathname = queryIdx >= 0 ? rawPath.slice(0, queryIdx) : rawPath;
  const rawQuery = queryIdx >= 0 ? rawPath.slice(queryIdx + 1) : "";

  const queryParameters: Record<string, string> = {};
  if (rawQuery) {
    const searchParams = new URLSearchParams(rawQuery);
    searchParams.forEach((value, key) => {
      if (key !== "ik-s" && key !== "ik-t") {
        queryParameters[key] = value;
      }
    });
  }

  if (params.attachment) {
    queryParameters["ik-attachment"] = "true";
  }

  const hasQueryParams = Object.keys(queryParameters).length > 0;

  const client = getImageKitClient();
  return client.helper.buildSrc({
    urlEndpoint: endpoint,
    src: pathname,
    signed: true,
    expiresIn: params.expiresInSeconds ?? 300,
    ...(hasQueryParams ? { queryParameters } : {}),
  });
}

/**
 * Pure signing-oracle protection: verifies that a requested media URL belongs strictly
 * to the configured ImageKit endpoint AND starts with the target lesson's `videoPath`
 * (allowing either the exact file or HLS manifest/segments under `${videoPath}/...`),
 * blocking raw and percent-encoded path traversal (`..`, `%2e%2e`), backslashes,
 * foreign hosts, or other lessons' paths.
 *
 * Returns the validated normalized relative path (with original query string) to sign,
 * or null if the URL is rejected.
 */
export function resolveAllowedLessonMediaPath(params: {
  requestedUrl: string;
  lessonVideoPath: string;
  urlEndpoint: string;
}): string | null {
  const endpoint = params.urlEndpoint.trim().replace(/\/+$/, "");
  if (!endpoint) return null;

  const normalizedLessonPath = params.lessonVideoPath.startsWith("/")
    ? params.lessonVideoPath.split("?")[0]
    : `/${params.lessonVideoPath.split("?")[0]}`;

  if (
    !normalizedLessonPath ||
    normalizedLessonPath === "/" ||
    hasPathTraversal(normalizedLessonPath)
  ) {
    return null;
  }

  const beforeQuery = params.requestedUrl.trim().split(/[?#]/, 1)[0];
  if (beforeQuery.includes("\\")) {
    return null;
  }

  const rawPath = extractRawUrlPathname(beforeQuery);
  if (!rawPath || hasPathTraversal(rawPath)) {
    return null;
  }

  let parsedRequested: URL;
  let parsedEndpoint: URL;
  try {
    parsedRequested = new URL(params.requestedUrl);
    parsedEndpoint = new URL(endpoint);
  } catch {
    return null;
  }

  if (parsedRequested.origin !== parsedEndpoint.origin) return null;

  const endpointPrefix = parsedEndpoint.pathname.replace(/\/+$/, "");
  const normalizedPathname = parsedRequested.pathname;

  if (hasPathTraversal(normalizedPathname)) {
    return null;
  }

  if (endpointPrefix && !normalizedPathname.startsWith(`${endpointPrefix}/`)) {
    return null;
  }

  const relativePath = endpointPrefix
    ? normalizedPathname.slice(endpointPrefix.length)
    : normalizedPathname;

  if (
    relativePath !== normalizedLessonPath &&
    !relativePath.startsWith(`${normalizedLessonPath}/`)
  ) {
    return null;
  }

  return `${relativePath}${parsedRequested.search}`;
}

export function isAllowedLessonMediaUrl(params: {
  requestedUrl: string;
  lessonVideoPath: string;
  urlEndpoint: string;
}): boolean {
  return resolveAllowedLessonMediaPath(params) !== null;
}
