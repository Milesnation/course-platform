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

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
        throw new Error("Valid courseId is required for lesson video uploads.");
      }
      if (!lessonId || !UUID_REGEX.test(lessonId)) {
        throw new Error("Valid lessonId is required for lesson video uploads.");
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
        throw new Error("Valid courseId is required for attachment uploads.");
      }
      if (!lessonId || !UUID_REGEX.test(lessonId)) {
        throw new Error("Valid lessonId is required for attachment uploads.");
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

/**
 * Generates a short-lived signed ImageKit URL for private videos or attachments.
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

  const normalizedPath = params.path.startsWith("/")
    ? params.path
    : `/${params.path}`;

  const client = getImageKitClient();
  return client.helper.buildSrc({
    urlEndpoint: endpoint,
    src: normalizedPath,
    signed: true,
    expiresIn: params.expiresInSeconds ?? 300,
    ...(params.attachment
      ? { queryParameters: { "ik-attachment": "true" } }
      : {}),
  });
}

/**
 * Pure signing-oracle protection: verifies that a requested media URL belongs strictly
 * to the configured ImageKit endpoint AND starts with the target lesson's `videoPath`
 * (allowing either the exact file or HLS manifest/segments under `${videoPath}/...`),
 * blocking path traversal (`..`), foreign hosts, or other lessons' paths.
 */
export function isAllowedLessonMediaUrl(params: {
  requestedUrl: string;
  lessonVideoPath: string;
  urlEndpoint: string;
}): boolean {
  const endpoint = params.urlEndpoint.trim().replace(/\/+$/, "");
  if (!endpoint) return false;

  const normalizedLessonPath = params.lessonVideoPath.startsWith("/")
    ? params.lessonVideoPath.split("?")[0]
    : `/${params.lessonVideoPath.split("?")[0]}`;

  if (!normalizedLessonPath || normalizedLessonPath === "/") return false;

  let parsedRequested: URL;
  let parsedEndpoint: URL;
  try {
    parsedRequested = new URL(params.requestedUrl);
    parsedEndpoint = new URL(endpoint);
  } catch {
    return false;
  }

  if (parsedRequested.origin !== parsedEndpoint.origin) return false;

  const endpointPrefix = parsedEndpoint.pathname.replace(/\/+$/, "");
  const rawPathname = parsedRequested.pathname;

  if (rawPathname.includes("..") || rawPathname.includes("\\")) {
    return false;
  }

  if (endpointPrefix && !rawPathname.startsWith(`${endpointPrefix}/`)) {
    return false;
  }

  const relativePath = endpointPrefix
    ? rawPathname.slice(endpointPrefix.length)
    : rawPathname;

  return (
    relativePath === normalizedLessonPath ||
    relativePath.startsWith(`${normalizedLessonPath}/`)
  );
}
