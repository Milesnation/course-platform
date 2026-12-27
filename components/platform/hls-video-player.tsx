"use client";

import * as React from "react";
import Hls, {
  type HlsConfig,
  type LoaderCallbacks,
  type LoaderConfiguration,
  type LoaderContext,
} from "hls.js";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface HlsVideoPlayerProps {
  lessonId: string;
  /** Unsigned ImageKit HLS manifest URL (e.g. https://ik.imagekit.io/.../video.mp4/ik-master.m3u8?tr=sr-360_480_720_1080) */
  hlsManifestUrl?: string;
  /** Optional server-signed direct video URL used as instant fallback if HLS rendition is unavailable */
  fallbackSignedUrl?: string;
  poster?: string;
  videoRef?: React.RefObject<HTMLVideoElement | null>;
  onLoadedMetadata?: React.ReactEventHandler<HTMLVideoElement>;
  onTimeUpdate?: React.ReactEventHandler<HTMLVideoElement>;
  onPause?: React.ReactEventHandler<HTMLVideoElement>;
  onEnded?: React.ReactEventHandler<HTMLVideoElement>;
  className?: string;
}

interface QualityOption {
  index: number;
  label: string;
}

interface SignedUrlCacheEntry {
  signedUrl: string;
  expiresAtMs: number;
}

function stripImageKitSignature(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.delete("ik-s");
    parsed.searchParams.delete("ik-t");
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

export function HlsVideoPlayer({
  lessonId,
  hlsManifestUrl,
  fallbackSignedUrl,
  poster,
  videoRef: externalVideoRef,
  onLoadedMetadata,
  onTimeUpdate,
  onPause,
  onEnded,
  className,
}: HlsVideoPlayerProps) {
  const internalVideoRef = React.useRef<HTMLVideoElement | null>(null);
  const hlsInstanceRef = React.useRef<Hls | null>(null);
  const signedUrlCacheRef = React.useRef<Map<string, SignedUrlCacheEntry>>(
    new Map()
  );
  const directRecoveryAttemptsRef = React.useRef(0);
  const isActiveRef = React.useRef(false);

  const [mode, setMode] = React.useState<"hls" | "direct">(
    hlsManifestUrl ? "hls" : "direct"
  );
  const [directSrc, setDirectSrc] = React.useState<string | null>(
    fallbackSignedUrl ?? null
  );
  const [initializing, setInitializing] = React.useState(true);
  const [playbackError, setPlaybackError] = React.useState<string | null>(null);
  const [retryToken, setRetryToken] = React.useState(0);
  const [qualities, setQualities] = React.useState<QualityOption[]>([]);
  const [selectedLevel, setSelectedLevel] = React.useState<number>(-1);

  const setMergedVideoRef = React.useCallback(
    (node: HTMLVideoElement | null) => {
      internalVideoRef.current = node;
      if (externalVideoRef) {
        (
          externalVideoRef as React.MutableRefObject<HTMLVideoElement | null>
        ).current = node;
      }
    },
    [externalVideoRef]
  );

  // Reset state whenever the target lesson or source changes
  React.useEffect(() => {
    signedUrlCacheRef.current.clear();
    directRecoveryAttemptsRef.current = 0;
    setMode(hlsManifestUrl ? "hls" : "direct");
    setDirectSrc(fallbackSignedUrl ?? null);
    setPlaybackError(null);
    setQualities([]);
    setSelectedLevel(-1);
    setInitializing(true);
  }, [lessonId, hlsManifestUrl, fallbackSignedUrl]);

  const signMediaUrl = React.useCallback(
    async (targetUrl?: string): Promise<string> => {
      const canonical = targetUrl ? stripImageKitSignature(targetUrl) : "__direct__";
      const now = Date.now();
      const cached = signedUrlCacheRef.current.get(canonical);
      if (cached && cached.expiresAtMs > now) {
        return cached.signedUrl;
      }

      const res = await fetch("/api/media/sign-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(
          targetUrl ? { lessonId, url: canonical } : { lessonId }
        ),
      });

      const data = (await res.json().catch(() => ({}))) as {
        signedUrl?: string;
        expiresInSeconds?: number;
        error?: string;
      };

      if (!res.ok || !data.signedUrl) {
        throw new Error(data.error || `Media signing failed (HTTP ${res.status})`);
      }

      // Cache with a 60s safety buffer so segments never hit an expired signature
      const ttlSeconds = Math.max(60, (data.expiresInSeconds ?? 300) - 60);
      signedUrlCacheRef.current.set(canonical, {
        signedUrl: data.signedUrl,
        expiresAtMs: now + ttlSeconds * 1000,
      });

      return data.signedUrl;
    },
    [lessonId]
  );

  const switchToDirectFallback = React.useCallback(async () => {
    hlsInstanceRef.current?.destroy();
    hlsInstanceRef.current = null;
    setQualities([]);
    setSelectedLevel(-1);
    setMode("direct");

    try {
      const freshUrl = await signMediaUrl();
      setDirectSrc(freshUrl);
      setPlaybackError(null);
    } catch (err) {
      if (fallbackSignedUrl) {
        setDirectSrc(fallbackSignedUrl);
        setPlaybackError(null);
      } else {
        setPlaybackError(
          err instanceof Error
            ? err.message
            : "Could not load video stream. Please retry."
        );
      }
    } finally {
      setInitializing(false);
    }
  }, [fallbackSignedUrl, signMediaUrl]);

  React.useEffect(() => {
    const video = internalVideoRef.current;
    if (!video) return;

    let cancelled = false;
    isActiveRef.current = true;

    const cleanupHls = () => {
      if (hlsInstanceRef.current) {
        hlsInstanceRef.current.destroy();
        hlsInstanceRef.current = null;
      }
    };

    const stopVideoElement = () => {
      isActiveRef.current = false;
      try {
        video.pause();
        video.removeAttribute("src");
        video.load();
      } catch {
        // Ignore teardown errors
      }
    };

    const pauseIfHidden = () => {
      if (document.visibilityState === "hidden") {
        try {
          video.pause();
        } catch {
          // Ignore pause errors
        }
      }
    };

    const pauseOnPageLeave = () => {
      try {
        video.pause();
      } catch {
        // Ignore pause errors
      }
    };

    document.addEventListener("visibilitychange", pauseIfHidden);
    window.addEventListener("pagehide", pauseOnPageLeave);
    window.addEventListener("beforeunload", pauseOnPageLeave);

    const detachLifecycleListeners = () => {
      document.removeEventListener("visibilitychange", pauseIfHidden);
      window.removeEventListener("pagehide", pauseOnPageLeave);
      window.removeEventListener("beforeunload", pauseOnPageLeave);
    };

    if (mode === "direct") {
      cleanupHls();
      if (directSrc) {
        video.src = directSrc;
        setInitializing(false);
      } else {
        void (async () => {
          try {
            const signed = await signMediaUrl();
            if (!cancelled) {
              setDirectSrc(signed);
              setPlaybackError(null);
            }
          } catch (err) {
            if (!cancelled) {
              setPlaybackError(
                err instanceof Error
                  ? err.message
                  : "Could not load signed video URL."
              );
            }
          } finally {
            if (!cancelled) setInitializing(false);
          }
        })();
      }
      return () => {
        cancelled = true;
        detachLifecycleListeners();
        stopVideoElement();
      };
    }

    if (!hlsManifestUrl) {
      setMode("direct");
      return () => {
        cancelled = true;
        detachLifecycleListeners();
      };
    }

    // Attach HLS.js with a custom signing loader (signs master manifest, variant playlists, and every segment)
    if (Hls.isSupported()) {
      const BaseLoader = Hls.DefaultConfig.loader;

      class SignedImageKitLoader extends BaseLoader {
        private aborted = false;

        abort() {
          this.aborted = true;
          super.abort();
        }

        load(
          context: LoaderContext,
          config: LoaderConfiguration,
          callbacks: LoaderCallbacks<LoaderContext>
        ) {
          this.aborted = false;
          signMediaUrl(context.url)
            .then((signedUrl) => {
              if (this.aborted || cancelled) return;
              super.load({ ...context, url: signedUrl }, config, callbacks);
            })
            .catch((err) => {
              if (this.aborted || cancelled) return;
              const message =
                err instanceof Error ? err.message : "Failed to sign HLS URL";
              callbacks.onError(
                { code: 403, text: message },
                context,
                null,
                this.stats
              );
            });
        }
      }

      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        loader: SignedImageKitLoader as unknown as HlsConfig["loader"],
      });

      hlsInstanceRef.current = hls;

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        if (cancelled) return;
        setInitializing(false);
        setPlaybackError(null);

        const seenHeights = new Set<number>();
        const opts: QualityOption[] = [];
        data.levels.forEach((level, idx) => {
          if (level.height && !seenHeights.has(level.height)) {
            seenHeights.add(level.height);
            opts.push({ index: idx, label: `${level.height}p` });
          }
        });
        opts.sort((a, b) => Number.parseInt(b.label, 10) - Number.parseInt(a.label, 10));
        setQualities(opts);
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (cancelled || !data.fatal) return;

        // If the HLS rendition is not available (e.g. still encoding or standard upload),
        // seamlessly fall back to a signed direct MP4 stream.
        if (
          data.type === Hls.ErrorTypes.NETWORK_ERROR &&
          (data.details === Hls.ErrorDetails.MANIFEST_LOAD_ERROR ||
            data.details === Hls.ErrorDetails.MANIFEST_LOAD_TIMEOUT ||
            data.details === Hls.ErrorDetails.MANIFEST_PARSING_ERROR)
        ) {
          void switchToDirectFallback();
          return;
        }

        if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hls.recoverMediaError();
          return;
        }

        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          // Clear expired signature cache and retry network load once before falling back
          signedUrlCacheRef.current.clear();
          hls.startLoad();
          return;
        }

        void switchToDirectFallback();
      });

      hls.loadSource(hlsManifestUrl);
      hls.attachMedia(video);

      return () => {
        cancelled = true;
        detachLifecycleListeners();
        cleanupHls();
        stopVideoElement();
      };
    }

    // Native HLS (Safari / iOS)
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      void (async () => {
        try {
          const signedManifest = await signMediaUrl(hlsManifestUrl);
          if (!cancelled) {
            video.src = signedManifest;
            setInitializing(false);
          }
        } catch {
          if (!cancelled) {
            await switchToDirectFallback();
          }
        }
      })();

      return () => {
        cancelled = true;
        detachLifecycleListeners();
        stopVideoElement();
      };
    }

    void switchToDirectFallback();

    return () => {
      cancelled = true;
      detachLifecycleListeners();
      cleanupHls();
      stopVideoElement();
    };
  }, [
    mode,
    hlsManifestUrl,
    directSrc,
    retryToken,
    signMediaUrl,
    switchToDirectFallback,
  ]);

  const handleQualityChange = (levelIndex: number) => {
    setSelectedLevel(levelIndex);
    if (hlsInstanceRef.current) {
      hlsInstanceRef.current.currentLevel = levelIndex;
    }
  };

  // Automatic re-signing recovery if a direct signed URL expires after a long pause
  const handleVideoError = async (
    e: React.SyntheticEvent<HTMLVideoElement>
  ) => {
    const video = e.currentTarget;
    if (!isActiveRef.current || (!video.currentSrc && !video.getAttribute("src"))) {
      return;
    }

    if (mode === "hls") {
      await switchToDirectFallback();
      return;
    }

    if (directRecoveryAttemptsRef.current < 2) {
      directRecoveryAttemptsRef.current += 1;
      const resumeAt = Number.isFinite(video.currentTime)
        ? video.currentTime
        : 0;
      signedUrlCacheRef.current.clear();
      try {
        const freshUrl = await signMediaUrl();
        setDirectSrc(freshUrl);
        setPlaybackError(null);
        if (resumeAt > 1) {
          const restore = () => {
            video.currentTime = resumeAt;
            video.removeEventListener("loadedmetadata", restore);
          };
          video.addEventListener("loadedmetadata", restore);
        }
        return;
      } catch {
        // Fall through to visible error state
      }
    }

    setPlaybackError(
      "Playback could not be started. Click retry to refresh your signed video stream."
    );
  };

  const handleRetry = () => {
    signedUrlCacheRef.current.clear();
    directRecoveryAttemptsRef.current = 0;
    setPlaybackError(null);
    setInitializing(true);
    setMode(hlsManifestUrl ? "hls" : "direct");
    setRetryToken((n) => n + 1);
  };

  return (
    <div className={cn("relative h-full w-full bg-black", className)}>
      <video
        ref={setMergedVideoRef}
        poster={poster}
        controls
        playsInline
        onLoadedMetadata={(e) => {
          setInitializing(false);
          onLoadedMetadata?.(e);
        }}
        onTimeUpdate={onTimeUpdate}
        onPause={onPause}
        onEnded={onEnded}
        onError={(e) => void handleVideoError(e)}
        className="absolute inset-0 h-full w-full bg-black object-contain"
      />

      {/* HLS Adaptive Quality Selector */}
      {mode === "hls" && qualities.length > 1 && !playbackError && (
        <div className="absolute right-3 top-3 z-20">
          <select
            aria-label="Video quality"
            value={selectedLevel}
            onChange={(e) =>
              handleQualityChange(Number.parseInt(e.target.value, 10))
            }
            className="h-7 rounded-lg border border-white/15 bg-black/70 px-2 font-mono text-[11px] font-medium text-white backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
          >
            <option value={-1} className="bg-zinc-900">
              Auto (HLS)
            </option>
            {qualities.map((q) => (
              <option key={q.index} value={q.index} className="bg-zinc-900">
                {q.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Initial signing / stream attachment overlay */}
      {initializing && !playbackError && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/45">
          <Loader2 className="size-7 animate-spin text-primary" />
        </div>
      )}

      {/* Playback error + retry overlay */}
      {playbackError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/85 p-6 text-center backdrop-blur-sm">
          <AlertCircle className="size-8 text-destructive" />
          <p className="max-w-sm text-sm font-medium text-white">
            {playbackError}
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleRetry}
          >
            <RefreshCw className="size-3.5" />
            Retry stream
          </Button>
        </div>
      )}
    </div>
  );
}
