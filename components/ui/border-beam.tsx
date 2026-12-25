import * as React from "react";
import { cn } from "@/lib/utils";

interface BorderBeamProps {
  className?: string;
  durationSeconds?: number;
}

/**
 * 21st.dev-inspired Border Beam — a restrained luminous periwinkle light sweep
 * orbiting a card perimeter. Reserved strictly for high-focus conversion panels
 * (Featured Lifetime pricing tier & Closing Horizon CTA).
 */
export function BorderBeam({
  className,
  durationSeconds = 9,
}: BorderBeamProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]",
        className
      )}
      style={{
        padding: "1px",
        mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
        WebkitMask:
          "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
        maskComposite: "exclude",
        WebkitMaskComposite: "xor",
      }}
    >
      <div
        className="absolute left-1/2 top-1/2 aspect-square w-[160%] -translate-x-1/2 -translate-y-1/2"
        style={{
          background:
            "conic-gradient(from 0deg, transparent 0deg, transparent 275deg, color-mix(in srgb, var(--primary) 28%, transparent) 305deg, var(--primary) 335deg, color-mix(in srgb, var(--primary) 22%, transparent) 352deg, transparent 360deg)",
          animation: `border-beam-spin ${durationSeconds}s linear infinite`,
        }}
      />
    </div>
  );
}
