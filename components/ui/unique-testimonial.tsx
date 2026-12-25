"use client";

import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";

export interface UniqueTestimonialItem {
  id: string | number;
  quote: string;
  author: string;
  role: string;
  avatar: string;
  courseTag?: string;
}

const DEFAULT_TESTIMONIALS: UniqueTestimonialItem[] =
  siteConfig.testimonials.map((t) => ({
    id: t.id,
    quote: t.quote,
    author: t.name,
    role: `${t.role} · ${t.company}`,
    avatar: t.avatar,
    courseTag: t.courseTag,
  }));

interface TestimonialsProps {
  items?: UniqueTestimonialItem[];
  className?: string;
}

export function Testimonials({
  items = DEFAULT_TESTIMONIALS,
  className,
}: TestimonialsProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [isAnimating, setIsAnimating] = React.useState(false);
  const [displayedIndex, setDisplayedIndex] = React.useState(0);
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);

  const timersRef = React.useRef<number[]>([]);

  React.useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  if (items.length === 0) return null;

  const displayed = items[displayedIndex] ?? items[0];

  const handleSelect = (index: number) => {
    if (index === activeIndex || isAnimating) return;
    setIsAnimating(true);

    const swapTimer = window.setTimeout(() => {
      setDisplayedIndex(index);
      setActiveIndex(index);
      const settleTimer = window.setTimeout(() => {
        setIsAnimating(false);
      }, 360);
      timersRef.current.push(settleTimer);
    }, 180);

    timersRef.current.push(swapTimer);
  };

  return (
    <div
      className={cn(
        "flex flex-col items-center gap-8 py-6 sm:py-10",
        className
      )}
    >
      {/* Quote Container */}
      <div className="relative flex min-h-[120px] w-full max-w-3xl items-center justify-center px-6 sm:px-12">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-5 left-0 select-none font-serif text-7xl leading-none text-foreground/[0.07] sm:-left-2"
        >
          &ldquo;
        </span>

        <blockquote
          aria-live="polite"
          className={cn(
            "max-w-2xl text-center text-xl font-normal leading-relaxed tracking-[-0.015em] text-foreground transition-all duration-400 ease-out sm:text-2xl",
            isAnimating
              ? "scale-[0.98] opacity-0 blur-sm"
              : "scale-100 opacity-100 blur-0"
          )}
        >
          {displayed.quote}
        </blockquote>

        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-7 right-0 select-none font-serif text-7xl leading-none text-foreground/[0.07] sm:-right-2"
        >
          &rdquo;
        </span>
      </div>

      <div className="mt-1 flex flex-col items-center gap-6">
        {/* Role & course context */}
        <div
          className={cn(
            "flex flex-col items-center gap-1.5 text-center transition-all duration-500 ease-out",
            isAnimating
              ? "translate-y-2 opacity-0"
              : "translate-y-0 opacity-100"
          )}
        >
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            {displayed.role}
          </p>
          {displayed.courseTag && (
            <span className="font-mono text-[11px] text-primary">
              {displayed.courseTag}
            </span>
          )}
        </div>

        {/* Interactive Avatar Pills */}
        <div
          role="tablist"
          aria-label="Developer reviews"
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {items.map((testimonial, index) => {
            const isActive = activeIndex === index;
            const isHovered = hoveredIndex === index && !isActive;
            const showName = isActive || isHovered;

            return (
              <button
                key={testimonial.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Read review from ${testimonial.author}`}
                onClick={() => handleSelect(index)}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                onFocus={() => setHoveredIndex(index)}
                onBlur={() => setHoveredIndex(null)}
                className={cn(
                  "relative flex items-center gap-0 rounded-full cursor-pointer",
                  "transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  isActive
                    ? "bg-foreground shadow-lg"
                    : "bg-transparent hover:bg-secondary/85",
                  showName ? "py-1.5 pl-1.5 pr-4" : "p-1"
                )}
              >
                {/* Avatar with smooth ring animation */}
                <div className="relative size-9 shrink-0 overflow-hidden rounded-full bg-secondary">
                  <Image
                    src={testimonial.avatar}
                    alt={testimonial.author}
                    fill
                    sizes="36px"
                    className={cn(
                      "rounded-full object-cover",
                      "transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)]",
                      isActive ? "ring-2 ring-background/30" : "ring-0",
                      !isActive && "hover:scale-105"
                    )}
                  />
                </div>

                <div
                  className={cn(
                    "grid transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)]",
                    showName
                      ? "ml-2.5 grid-cols-[1fr] opacity-100"
                      : "ml-0 grid-cols-[0fr] opacity-0"
                  )}
                >
                  <div className="overflow-hidden">
                    <span
                      className={cn(
                        "block whitespace-nowrap text-sm font-medium transition-colors duration-300",
                        isActive ? "text-background" : "text-foreground"
                      )}
                    >
                      {testimonial.author}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
