"use client";

import * as React from "react";

/**
 * Full-bleed 1080p animated Obsidian Meridian sphere & orbital rings background
 * generated via Google Flow (Nano Banana 3 + Veo 3.1) for the Meridian sign-in stage.
 *
 * Features:
 * - Instant LCP via static first-frame poster behind the video
 * - Seamless micro-crossfade across the 8s loop boundary
 * - Automatic pause on prefers-reduced-motion
 * - Directional readability scrims keeping the right sign-in panel and upper-left
 *   editorial typography crisp while letting the glowing meridian sphere shine cleanly
 */
export function SignInHorizonBackground() {
  const videoRef = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) {
      video.pause();
      video.currentTime = 0;
      return;
    }

    let frameId = 0;
    const FADE_WINDOW = 0.6; // seconds at start & end of 8s clip for seamless loop

    const updateOpacity = () => {
      const duration = video.duration;
      if (Number.isFinite(duration) && duration > FADE_WINDOW * 2) {
        const t = video.currentTime;
        let alpha = 1;
        if (t < FADE_WINDOW) {
          alpha = 0.48 + 0.52 * (t / FADE_WINDOW);
        } else if (t > duration - FADE_WINDOW) {
          alpha = 0.48 + 0.52 * ((duration - t) / FADE_WINDOW);
        }
        video.style.opacity = alpha.toFixed(3);
      }
      frameId = window.requestAnimationFrame(updateOpacity);
    };

    const startPlayback = () => {
      video.play().catch(() => {
        // Autoplay fallback handled gracefully by poster frame
      });
      frameId = window.requestAnimationFrame(updateOpacity);
    };

    startPlayback();

    const handleMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        window.cancelAnimationFrame(frameId);
        video.pause();
        video.style.opacity = "1";
      } else {
        startPlayback();
      }
    };

    mediaQuery.addEventListener("change", handleMotionChange);

    return () => {
      window.cancelAnimationFrame(frameId);
      mediaQuery.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#040714] select-none"
    >
      <div className="relative mx-auto h-full w-full max-w-[1920px]">
        {/* Static first-frame backing so the luminous meridian rim never flickers on load or loop seam */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/signin-horizon-poster.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[26%_30%] opacity-75 lg:translate-y-[14%] lg:scale-[1.06] lg:object-left-bottom"
        />

        {/* 1080p Google Flow animated obsidian meridian sphere & orbital rings */}
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster="/images/signin-horizon-poster.jpg"
          className="absolute inset-0 h-full w-full object-cover object-[26%_30%] will-change-[opacity] lg:translate-y-[14%] lg:scale-[1.06] lg:object-left-bottom"
        >
          <source src="/videos/signin-horizon.mp4" type="video/mp4" />
        </video>

        {/* Top atmospheric veil for header & upper-left headline legibility */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, #040714 0%, rgba(4, 7, 20, 0.78) 18%, rgba(4, 7, 20, 0.24) 36%, transparent 56%, rgba(4, 7, 20, 0.52) 90%, #040714 100%)",
          }}
        />

        {/* Desktop right-column readability wash so the sign-in panel floats over calm obsidian space */}
        <div
          className="absolute inset-0 hidden lg:block"
          style={{
            background:
              "linear-gradient(90deg, rgba(4, 7, 20, 0.22) 0%, transparent 18%, transparent 50%, rgba(4, 7, 20, 0.56) 72%, rgba(4, 7, 20, 0.88) 100%)",
          }}
        />

        {/* Mobile balanced readability scrim so stacked headline and card stay high-contrast */}
        <div
          className="absolute inset-0 lg:hidden"
          style={{
            background:
              "radial-gradient(ellipse 95% 65% at 50% 62%, rgba(4, 7, 20, 0.66) 0%, rgba(4, 7, 20, 0.42) 60%, rgba(4, 7, 20, 0.75) 100%)",
          }}
        />

        {/* Subtle side edge blends on ultrawide displays */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, #040714 0%, transparent 8%, transparent 92%, #040714 100%)",
          }}
        />
      </div>
    </div>
  );
}
