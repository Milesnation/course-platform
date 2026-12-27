"use client";

import * as React from "react";
import {
  IKVideoPlayer,
  type IKPlayerOptions,
  type IKVideoPlayerRef,
  type SourceOptions,
} from "@imagekit/video-player/react";
import "@imagekit/video-player/styles.css";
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
  const playerRef = React.useRef<IKVideoPlayerRef>(null);

  // Keep latest callbacks in refs so memoized Video.js options never re-initialize the player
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

  // Sign every private resource (HLS manifest, seek thumbnails, auto-poster, etc.) on the server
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

  const ikOptions = React.useMemo<IKPlayerOptions>(
    () => ({
      imagekitId,
      abs: {
        protocol: "hls",
        sr: [360, 480, 720, 1080],
      },
      seekThumbnails: true,
      hideContextMenu: Boolean(lessonId),
      ...(lessonId ? { signerFn } : {}),
    }),
    [imagekitId, lessonId, signerFn]
  );

  const videoJsOptions = React.useMemo(
    () => ({
      controls: true,
      autoplay: autoPlay,
      fluid: true,
      responsive: true,
      aspectRatio: "16:9",
      playsinline: true,
      playbackRates: [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2],
    }),
    [autoPlay]
  );

  const source = React.useMemo<SourceOptions>(
    () => ({
      src,
      ...(poster ? { poster: { src: poster } } : {}),
      ...(title ? { info: { title, description: description ?? "" } } : {}),
    }),
    [src, poster, title, description]
  );

  // Wire Video.js events, resume seeking, and auto-pause/teardown on route exit or tab hide
  React.useEffect(() => {
    let active = true;
    let pollTimer: number | undefined;
    let attachedPlayer: ReturnType<IKVideoPlayerRef["getPlayer"]> = null;
    let hasRestoredTimestamp = false;

    const getDuration = (
      player: NonNullable<ReturnType<IKVideoPlayerRef["getPlayer"]>>
    ) => {
      const dur = player.duration();
      return typeof dur === "number" && Number.isFinite(dur) && dur > 0
        ? dur
        : 0;
    };

    const getTime = (
      player: NonNullable<ReturnType<IKVideoPlayerRef["getPlayer"]>>
    ) => {
      const t = player.currentTime();
      return typeof t === "number" && Number.isFinite(t) && t >= 0 ? t : 0;
    };

    const handleLoadedMetadata = () => {
      if (!attachedPlayer || hasRestoredTimestamp) return;
      hasRestoredTimestamp = true;
      const resumeAt = callbacksRef.current.initialWatchedSeconds;
      const dur = getDuration(attachedPlayer);
      if (resumeAt > 2 && (dur === 0 || resumeAt < dur * 0.95)) {
        attachedPlayer.currentTime(resumeAt);
      }
    };

    const handleTimeUpdate = () => {
      if (!attachedPlayer) return;
      callbacksRef.current.onTimeUpdate?.(
        getTime(attachedPlayer),
        getDuration(attachedPlayer)
      );
    };

    const handlePause = () => {
      if (!attachedPlayer) return;
      callbacksRef.current.onPause?.(
        getTime(attachedPlayer),
        getDuration(attachedPlayer)
      );
    };

    const handleEnded = () => {
      if (!attachedPlayer) return;
      callbacksRef.current.onEnded?.(
        getDuration(attachedPlayer) || getTime(attachedPlayer)
      );
    };

    const pausePlayer = () => {
      try {
        if (attachedPlayer && !attachedPlayer.isDisposed()) {
          attachedPlayer.pause();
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

    const attach = () => {
      if (!active) return;
      const player = playerRef.current?.getPlayer();
      if (!player || player.isDisposed()) {
        pollTimer = window.setTimeout(attach, 50);
        return;
      }

      attachedPlayer = player;
      if (getCurrentTimeRef) {
        getCurrentTimeRef.current = () =>
          attachedPlayer && !attachedPlayer.isDisposed()
            ? getTime(attachedPlayer)
            : 0;
      }

      player.on("loadedmetadata", handleLoadedMetadata);
      player.on("timeupdate", handleTimeUpdate);
      player.on("pause", handlePause);
      player.on("ended", handleEnded);
    };

    attach();

    return () => {
      active = false;
      if (pollTimer !== undefined) {
        window.clearTimeout(pollTimer);
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", pausePlayer);
      window.removeEventListener("beforeunload", pausePlayer);

      if (getCurrentTimeRef) {
        getCurrentTimeRef.current = null;
      }

      if (attachedPlayer && !attachedPlayer.isDisposed()) {
        attachedPlayer.off("loadedmetadata", handleLoadedMetadata);
        attachedPlayer.off("timeupdate", handleTimeUpdate);
        attachedPlayer.off("pause", handlePause);
        attachedPlayer.off("ended", handleEnded);
        pausePlayer();
      }
      attachedPlayer = null;
    };
  }, [src, lessonId, getCurrentTimeRef]);

  return (
    <div
      className={cn(
        "ik-player-shell relative h-full w-full overflow-hidden bg-black [&_.video-js]:h-full [&_.video-js]:w-full",
        className
      )}
    >
      <IKVideoPlayer
        ref={playerRef}
        ikOptions={ikOptions}
        videoJsOptions={videoJsOptions}
        source={source}
      />
    </div>
  );
}
