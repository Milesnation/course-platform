"use client";

import * as React from "react";

/**
 * Full-bleed 1080p animated rotating globe background for the hero section.
 * Features:
 * - Instant LCP via static first-frame poster image behind the video
 * - Seamless micro-crossfade at the 8s loop boundary
 * - Automatic pause on prefers-reduced-motion
 * - Surgical center readability scrim & edge vignettes blending into #040714
 */
export function HeroGlobeBackground() {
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
    const FADE_WINDOW = 0.55; // seconds at start & end of 8s clip for seamless loop

    const updateOpacity = () => {
      const duration = video.duration;
      if (Number.isFinite(duration) && duration > FADE_WINDOW * 2) {
        const t = video.currentTime;
        let alpha = 1;
        if (t < FADE_WINDOW) {
          alpha = 0.45 + 0.55 * (t / FADE_WINDOW);
        } else if (t > duration - FADE_WINDOW) {
          alpha = 0.45 + 0.55 * ((duration - t) / FADE_WINDOW);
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
      className="pointer-events-none absolute inset-x-0 -top-10 -z-10 h-[960px] overflow-hidden bg-[#040714] select-none sm:top-0 sm:h-[1080px] lg:h-[1180px]"
    >
      <div className="relative mx-auto h-full w-full max-w-[1800px]">
        {/* Static first-frame backing so the luminous arc never flickers during load or loop seam */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-globe-poster.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-top opacity-65"
        />

        {/* 1080p rotating globe animation */}
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster="/images/hero-globe-poster.jpg"
          className="absolute inset-0 h-full w-full object-cover object-top will-change-[opacity]"
        >
          <source src="/videos/hero-globe.mp4" type="video/mp4" />
        </video>

        {/* Center radial readability scrim so white headline & subtitle stay razor-sharp over rotating dots */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 54% 40% at 50% 48%, rgba(4, 7, 20, 0.56) 0%, rgba(4, 7, 20, 0.22) 58%, transparent 100%)",
          }}
        />

        {/* Subtle side edge blends on ultrawide displays */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, #040714 0%, transparent 12%, transparent 88%, #040714 100%)",
          }}
        />

        {/* Top sky & bottom horizon fade cleanly into #040714 */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(4, 7, 20, 0.42) 0%, transparent 14%, transparent 66%, rgba(4, 7, 20, 0.88) 88%, #040714 100%)",
          }}
        />
      </div>
    </div>
  );
}
