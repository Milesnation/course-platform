"use client";

import * as React from "react";

interface ManagedVideoPlayerProps {
  src: string;
  poster?: string;
  autoPlay?: boolean;
  className?: string;
}

/**
 * Direct HTML5 video player (e.g. course preview trailers) that automatically
 * pauses when the tab hides and stops/unloads media on route exit or unmount.
 */
export function ManagedVideoPlayer({
  src,
  poster,
  autoPlay = false,
  className,
}: ManagedVideoPlayerProps) {
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const hasActivatedOnceRef = React.useRef(false);

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const shouldAutoPlay = autoPlay && !hasActivatedOnceRef.current;
    hasActivatedOnceRef.current = true;

    video.src = src;
    if (shouldAutoPlay) {
      void video.play().catch(() => {
        // Browser may block autoplay without gesture
      });
    }

    const pauseMedia = () => {
      try {
        video.pause();
      } catch {
        // Ignore pause errors
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        pauseMedia();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", pauseMedia);
    window.addEventListener("beforeunload", pauseMedia);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", pauseMedia);
      window.removeEventListener("beforeunload", pauseMedia);
      try {
        video.pause();
        video.removeAttribute("src");
        video.load();
      } catch {
        // Ignore teardown errors
      }
    };
  }, [src, autoPlay]);

  return (
    <video
      ref={videoRef}
      poster={poster}
      controls
      playsInline
      className={className}
    />
  );
}
