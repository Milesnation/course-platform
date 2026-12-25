"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Radius in px of the pointer-following glow */
  spotlightSize?: number;
}

/**
 * 21st.dev-inspired cursor-following Spotlight surface adapted to Obsidian Horizon tokens.
 * Uses CSS custom properties for zero React re-renders during pointer movement.
 */
export function SpotlightCard({
  className,
  children,
  spotlightSize = 360,
  onMouseMove,
  onMouseEnter,
  onMouseLeave,
  ...props
}: SpotlightCardProps) {
  const cardRef = React.useRef<HTMLDivElement>(null);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
      el.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
    }
    onMouseMove?.(event);
  };

  const handleMouseEnter = (event: React.MouseEvent<HTMLDivElement>) => {
    cardRef.current?.style.setProperty("--spot-opacity", "1");
    onMouseEnter?.(event);
  };

  const handleMouseLeave = (event: React.MouseEvent<HTMLDivElement>) => {
    cardRef.current?.style.setProperty("--spot-opacity", "0");
    onMouseLeave?.(event);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={
        {
          "--spot-x": "50%",
          "--spot-y": "0%",
          "--spot-opacity": "0",
          "--spot-size": `${spotlightSize}px`,
        } as React.CSSProperties
      }
      className={cn(
        "surface-panel group/spot relative overflow-hidden rounded-2xl transition-colors duration-200 hover:border-border-strong",
        className
      )}
      {...props}
    >
      {/* Pointer-following subtle luminous radial wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: "var(--spot-opacity)",
          background:
            "radial-gradient(var(--spot-size) circle at var(--spot-x) var(--spot-y), color-mix(in srgb, var(--primary) 16%, transparent), transparent 65%)",
        }}
      />
      <div className="relative z-10 h-full rounded-[inherit]">{children}</div>
    </div>
  );
}
