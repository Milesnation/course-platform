import * as React from "react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

interface BrandMarkProps {
  className?: string;
  showWordmark?: boolean;
}

export function BrandMark({
  className,
  showWordmark = true,
}: BrandMarkProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="meridian-star" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#94B5FF" />
            <stop offset="100%" stopColor="#5B82F6" />
          </linearGradient>
        </defs>
        <path
          d="M12 1.75C12.95 7.45 16.55 11.05 22.25 12C16.55 12.95 12.95 16.55 12 22.25C11.05 16.55 7.45 12.95 1.75 12C7.45 11.05 11.05 7.45 12 1.75Z"
          fill="url(#meridian-star)"
        />
        <circle cx="18.25" cy="6" r="1.45" fill="#9BB9FF" fillOpacity="0.85" />
      </svg>
      {showWordmark && (
        <span className="text-[0.95rem] font-semibold tracking-[0.14em] text-foreground">
          {siteConfig.name}
        </span>
      )}
    </span>
  );
}
