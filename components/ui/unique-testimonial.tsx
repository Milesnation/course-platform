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
  const [displayedIndex, setDisplayedIndex] = React.useState(0);
  const [fading, setFading] = React.useState(false);

  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (items.length === 0) return null;

  const displayed = items[displayedIndex] ?? items[0];
  const active = items[activeIndex] ?? items[0];

  // Immediately cancellable transition — rapid clicks always land on the latest selection
  const handleSelect = (index: number) => {
    if (index === activeIndex) return;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    setActiveIndex(index);
    setFading(true);

    timerRef.current = window.setTimeout(() => {
      setDisplayedIndex(index);
      setFading(false);
      timerRef.current = null;
    }, 120);
  };

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % items.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + items.length) % items.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = items.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      handleSelect(nextIndex);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      className={cn(
        "flex flex-col items-center gap-8 py-6 sm:py-10",
        className
      )}
    >
      {/* Active Review Panel */}
      <div
        id={`testimonial-panel-${active.id}`}
        role="tabpanel"
        aria-labelledby={`testimonial-tab-${active.id}`}
        className="flex w-full flex-col items-center gap-6"
      >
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
              "max-w-2xl text-center text-xl font-normal leading-relaxed tracking-[-0.015em] text-foreground transition-opacity duration-200 ease-out sm:text-2xl",
              fading ? "opacity-0" : "opacity-100"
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

        {/* Author, Role & Course Context */}
        <div
          className={cn(
            "flex flex-col items-center gap-1 text-center transition-opacity duration-200 ease-out",
            fading ? "opacity-0" : "opacity-100"
          )}
        >
          <p className="text-sm font-semibold text-foreground">
            {displayed.author}
          </p>
          <p className="text-xs font-medium tracking-[0.06em] text-muted-foreground">
            {displayed.role}
          </p>
          {displayed.courseTag && (
            <span className="mt-0.5 font-mono text-[11px] text-primary">
              {displayed.courseTag}
            </span>
          )}
        </div>
      </div>

      {/* Fixed-Width Avatar Selector Tabs (zero layout shift on hover or focus) */}
      <div
        role="tablist"
        aria-label="Developer reviews"
        className="flex flex-wrap items-center justify-center gap-2.5"
      >
        {items.map((testimonial, index) => {
          const isActive = activeIndex === index;

          return (
            <button
              key={testimonial.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={`testimonial-tab-${testimonial.id}`}
              type="button"
              role="tab"
              tabIndex={isActive ? 0 : -1}
              aria-selected={isActive}
              aria-controls={`testimonial-panel-${testimonial.id}`}
              aria-label={`Read review from ${testimonial.author}`}
              onClick={() => handleSelect(index)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
              className={cn(
                "relative flex size-11 items-center justify-center rounded-full p-1 transition-all duration-200 cursor-pointer",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                isActive
                  ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                  : "opacity-65 hover:opacity-100"
              )}
            >
              <span className="relative size-9 overflow-hidden rounded-full bg-secondary">
                <Image
                  src={testimonial.avatar}
                  alt={testimonial.author}
                  fill
                  sizes="36px"
                  className="rounded-full object-cover"
                />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
