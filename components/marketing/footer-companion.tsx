"use client";

import * as React from "react";

/**
 * Full-bleed animated Obsidian Horizon companion background for the footer,
 * engineered with the same cinematic architecture as HeroGlobeBackground:
 * - Instant first paint via static poster image backing behind the video
 * - Seamless micro-crossfade at the 8s loop boundary
 * - Auto-pause when scrolled offscreen (IntersectionObserver) & on prefers-reduced-motion
 * - Soft directional edge vignettes & right-side readability scrim blending into #040714
 */
export function FooterCompanion() {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container || !video) return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frameId = 0;
    let isVisible = false;
    const FADE_WINDOW = 0.5;

    const stopLoop = () => {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
      video.pause();
      video.style.opacity = "1";
    };

    const updateOpacity = () => {
      const duration = video.duration;
      if (Number.isFinite(duration) && duration > FADE_WINDOW * 2) {
        const t = video.currentTime;
        let alpha = 1;
        if (t < FADE_WINDOW) {
          alpha = 0.5 + 0.5 * (t / FADE_WINDOW);
        } else if (t > duration - FADE_WINDOW) {
          alpha = 0.5 + 0.5 * ((duration - t) / FADE_WINDOW);
        }
        video.style.opacity = alpha.toFixed(3);
      }
      frameId = window.requestAnimationFrame(updateOpacity);
    };

    const startPlayback = () => {
      if (mediaQuery.matches || !isVisible) return;
      video.play().catch(() => {
        // Autoplay fallback handled gracefully by poster frame
      });
      if (!frameId) {
        frameId = window.requestAnimationFrame(updateOpacity);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) {
          startPlayback();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    const handleMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        stopLoop();
        video.currentTime = 0;
      } else {
        startPlayback();
      }
    };

    mediaQuery.addEventListener("change", handleMotionChange);

    return () => {
      observer.disconnect();
      stopLoop();
      mediaQuery.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-14 -z-10 h-[330px] overflow-hidden bg-[#040714] select-none sm:h-[380px] lg:inset-0 lg:bottom-14 lg:h-auto"
    >
      <div className="relative mx-auto h-full w-full max-w-[1800px]">
        {/* Scene layer shifted left on desktop so the giant diorama owns the left half without colliding with links */}
        <div className="relative h-full w-full lg:-translate-x-[15%]">
          {/* Static first-frame backing prevents any flash during load or loop boundary */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/footer-companion-poster.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-[43%_78%] opacity-75 lg:object-[42%_82%]"
          />

          {/* Full-bleed looping Flow animation (playback controlled by IntersectionObserver + reduced-motion) */}
          <video
            ref={videoRef}
            muted
            loop
            playsInline
            preload="metadata"
            poster="/media/footer-companion-poster.jpg"
            tabIndex={-1}
            disablePictureInPicture
            className="absolute inset-0 h-full w-full object-cover object-[43%_78%] will-change-[opacity] lg:object-[42%_82%]"
          >
            <source src="/media/footer-companion.mp4" type="video/mp4" />
          </video>
        </div>

        {/* Right-side readability scrim on desktop so navigation columns sit on pure deep obsidian */}
        <div
          className="absolute inset-0 hidden lg:block"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, transparent 44%, rgba(4, 7, 20, 0.78) 62%, #040714 80%)",
          }}
        />

        {/* Subtle side edge blends on ultrawide displays */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, #040714 0%, transparent 10%, transparent 90%, #040714 100%)",
          }}
        />

        {/* Top & bottom obsidian horizon fades blending seamlessly into #040714 */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, #040714 0%, rgba(4, 7, 20, 0.55) 14%, transparent 30%, transparent 86%, rgba(4, 7, 20, 0.7) 95%, #040714 100%)",
          }}
        />
      </div>
    </div>
  );
}
