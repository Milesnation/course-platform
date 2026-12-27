"use client";

import * as React from "react";
import {
  videoPlayer,
  type IKPlayerOptions,
  type Player,
  type SourceOptions,
} from "@imagekit/video-player";
import "@imagekit/video-player/styles.css";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ImageKitVideoPlayerProps {
  /** ImageKit-powered video URL (e.g. https://ik.imagekit.io/<id>/private/videos/.../lesson.mp4) */
  src: string;
  /** When set, private URLs are signed per-request through POST /api/media/sign-video */
  lessonId?: string;
  poster?: string;
  title?: string;
  description?: string;
  autoPlay?: boolean;
  /** Resume timestamp in seconds when metadata finishes loading */
  initialWatchedSeconds?: number;
  /** Optional ref populated with a getter for current playback time in seconds */
  getCurrentTimeRef?: React.MutableRefObject<(() => number) | null>;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onPause?: (currentTime: number, duration: number) => void;
  onEnded?: (duration: number) => void;
  className?: string;
}

function resolveImageKitId(src: string): string {
  const envEndpoint =
    process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT?.trim() ?? "";
  for (const candidate of [envEndpoint, src]) {
    if (!candidate) continue;
    try {
      const parsed = new URL(candidate);
      const firstSegment = parsed.pathname.split("/").filter(Boolean)[0];
      if (firstSegment) return firstSegment;
    } catch {
      // Try next candidate
    }
  }
  return "";
}

function isPrivateImageKitUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname.endsWith("imagekit.io") &&
      parsed.pathname.includes("/private/")
    );
  } catch {
    return false;
  }
}

function buildHlsCheckUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.hostname.endsWith("imagekit.io")) return null;
    const basePath = parsed.pathname.replace(/\/+$/, "");
    parsed.pathname = `${basePath}/ik-master.m3u8`;
    parsed.search = "";
    parsed.searchParams.set("tr", "sr-360_480_720_1080");
    return parsed.toString();
  } catch {
    return null;
  }
}

function withOrigTrueParam(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.set("tr", "orig-true");
    return parsed.toString();
  } catch {
    const separator = rawUrl.includes("?") ? "&" : "?";
    return `${rawUrl}${separator}tr=orig-true`;
  }
}

/**
 * Official `@imagekit/video-player` wrapper using Video.js's imperative DOM mount pattern.
 *
 * Runs a fast `HEAD` preflight before initializing `videoPlayer()`:
 * - When ImageKit ABS HLS is available (200/202), mounts with HLS (`360p–1080p`) + seek thumbnails.
 * - When ImageKit rejects video transformations (e.g. free-plan quota exceeded -> 403),
 *   mounts once directly with `tr=orig-true` (zero video transformations) so playback
 *   starts immediately with zero Video.js error flashes or mid-init dispose crashes.
 */
export function ImageKitVideoPlayer({
  src,
  lessonId,
  poster,
  title,
  description,
  autoPlay = false,
  initialWatchedSeconds = 0,
  getCurrentTimeRef,
  onTimeUpdate,
  onPause,
  onEnded,
  className,
}: ImageKitVideoPlayerProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = React.useState(false);

  // Keep latest callbacks in refs so Video.js never re-initializes on parent re-renders
  const callbacksRef = React.useRef({
    initialWatchedSeconds,
    onTimeUpdate,
    onPause,
    onEnded,
  });
  React.useEffect(() => {
    callbacksRef.current = {
      initialWatchedSeconds,
      onTimeUpdate,
      onPause,
      onEnded,
    };
  }, [initialWatchedSeconds, onTimeUpdate, onPause, onEnded]);

  const imagekitId = React.useMemo(() => resolveImageKitId(src), [src]);

  // Sign every private resource (HLS manifest, seek thumbnails, orig-true MP4) on the server
  const signerFn = React.useCallback(
    async (url: string): Promise<string> => {
      if (!lessonId || !isPrivateImageKitUrl(url)) {
        return url;
      }

      const res = await fetch("/api/media/sign-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ lessonId, url }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        signedUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.signedUrl) {
        throw new Error(
          data.error || `Failed to sign media URL (HTTP ${res.status})`
        );
      }

      return data.signedUrl;
    },
    [lessonId]
  );

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let active = true;
    let player: Player | null = null;
    let hasRestoredTimestamp = false;
    const abortController = new AbortController();

    const getDuration = (p: Player) => {
      const dur = p.duration();
      return typeof dur === "number" && Number.isFinite(dur) && dur > 0
        ? dur
        : 0;
    };

    const getTime = (p: Player) => {
      const t = p.currentTime();
      return typeof t === "number" && Number.isFinite(t) && t >= 0 ? t : 0;
    };

    const handleLoadedMetadata = () => {
      if (!player || player.isDisposed() || hasRestoredTimestamp) return;
      hasRestoredTimestamp = true;
      const resumeAt = callbacksRef.current.initialWatchedSeconds;
      const dur = getDuration(player);
      if (resumeAt > 2 && (dur === 0 || resumeAt < dur * 0.95)) {
        player.currentTime(resumeAt);
      }
    };

    const handleTimeUpdate = () => {
      if (!player || player.isDisposed()) return;
      callbacksRef.current.onTimeUpdate?.(getTime(player), getDuration(player));
    };

    const handlePause = () => {
      if (!player || player.isDisposed()) return;
      callbacksRef.current.onPause?.(getTime(player), getDuration(player));
    };

    const handleEnded = () => {
      if (!player || player.isDisposed()) return;
      callbacksRef.current.onEnded?.(getDuration(player) || getTime(player));
    };

    const pausePlayer = () => {
      try {
        if (player && !player.isDisposed()) {
          player.pause();
        }
      } catch {
        // Ignore pause errors during teardown
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        pausePlayer();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", pausePlayer);
    window.addEventListener("beforeunload", pausePlayer);

    const mountPlayer = async () => {
      // Preflight whether ImageKit ABS HLS is available before initializing Video.js
      let useAbs = false;
      const hlsCheckUrl = buildHlsCheckUrl(src);
      if (hlsCheckUrl) {
        try {
          const checkTarget = lessonId
            ? await signerFn(hlsCheckUrl)
            : hlsCheckUrl;
          if (!active) return;
          const res = await fetch(checkTarget, {
            method: "HEAD",
            signal: abortController.signal,
          });
          useAbs = res.ok || res.status === 202;
        } catch {
          useAbs = false;
        }
      }

      if (!active) return;

      // Create a fresh <video> owned strictly by Video.js, never reconciled by React
      container.innerHTML = "";
      const videoEl = document.createElement("video");
      videoEl.className = "video-js vjs-default-skin";
      videoEl.setAttribute("controls", "");
      videoEl.setAttribute("playsinline", "");
      videoEl.setAttribute("preload", "auto");
      container.appendChild(videoEl);

      const ikOptions: IKPlayerOptions = {
        imagekitId,
        ...(useAbs
          ? {
              abs: {
                protocol: "hls",
                sr: [360, 480, 720, 1080],
              },
              seekThumbnails: true,
            }
          : {
              seekThumbnails: false,
            }),
        hideContextMenu: Boolean(lessonId),
        ...(lessonId ? { signerFn } : {}),
      };

      const videoJsOptions = {
        controls: true,
        autoplay: autoPlay,
        fluid: true,
        responsive: true,
        aspectRatio: "16:9",
        playsinline: true,
        playbackRates: [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2],
      };

      const effectiveSrc = useAbs ? src : withOrigTrueParam(src);
      const source: SourceOptions = {
        src: effectiveSrc,
        ...(poster ? { poster: { src: poster } } : {}),
        ...(title ? { info: { title, description: description ?? "" } } : {}),
      };

      player = videoPlayer(videoEl, ikOptions, videoJsOptions);

      // Guard against @imagekit/video-player@1.0.0-beta.9 calling Video.js UI
      // methods (e.g. getChild("BigPlayButton"), removeClass, poster, error)
      // inside async .finally() callbacks after the player has been disposed.
      const guardAfterDispose = <K extends keyof Player>(method: K) => {
        const instance = player;
        if (!instance) return;
        const original = instance[method];
        if (typeof original !== "function") return;
        const bound = (original as (...args: unknown[]) => unknown).bind(
          instance
        );
        (instance as unknown as Record<string, unknown>)[method as string] = (
          ...args: unknown[]
        ) => {
          if (instance.isDisposed()) return undefined;
          return bound(...args);
        };
      };

      guardAfterDispose("getChild");
      guardAfterDispose("addClass");
      guardAfterDispose("removeClass");
      guardAfterDispose("poster");
      guardAfterDispose("error");
      guardAfterDispose("options");

      if (getCurrentTimeRef) {
        getCurrentTimeRef.current = () =>
          player && !player.isDisposed() ? getTime(player) : 0;
      }

      player.on("loadedmetadata", handleLoadedMetadata);
      player.on("timeupdate", handleTimeUpdate);
      player.on("pause", handlePause);
      player.on("ended", handleEnded);

      player.src(source);
      if (active) {
        setReady(true);
      }
    };

    void mountPlayer();

    return () => {
      active = false;
      abortController.abort();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", pausePlayer);
      window.removeEventListener("beforeunload", pausePlayer);

      if (getCurrentTimeRef) {
        getCurrentTimeRef.current = null;
      }

      if (player && !player.isDisposed()) {
        player.off("loadedmetadata", handleLoadedMetadata);
        player.off("timeupdate", handleTimeUpdate);
        player.off("pause", handlePause);
        player.off("ended", handleEnded);
        pausePlayer();
        const toDispose = player;
        // Defer dispose slightly if Video.js is still finishing synchronous ready hooks
        window.setTimeout(() => {
          try {
            if (!toDispose.isDisposed()) {
              toDispose.dispose();
            }
          } catch {
            // Ignore teardown errors if DOM was already cleared
          }
        }, 0);
      }
      player = null;
      container.innerHTML = "";
    };
  }, [
    src,
    imagekitId,
    lessonId,
    poster,
    title,
    description,
    autoPlay,
    signerFn,
    getCurrentTimeRef,
  ]);

  return (
    <div
      className={cn(
        "ik-player-shell relative h-full w-full overflow-hidden bg-black [&_.video-js]:h-full [&_.video-js]:w-full",
        className
      )}
    >
      <div ref={containerRef} className="h-full w-full" />
      {!ready && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/70"
        >
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      )}
    </div>
  );
}
