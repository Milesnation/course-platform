"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { SignInHorizonBackground } from "@/components/auth/signin-horizon-background";
import { BrandMark } from "@/components/ui/brand-mark";
import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * Shared soft-blended field & surface classes for auth pages so inputs and
 * buttons melt organically into the animated Obsidian Horizon canvas instead
 * of drawing harsh, high-contrast rectangular outlines.
 */
export const authInputClassName =
  "h-11 w-full rounded-xl border border-[#94b2ff]/[0.08] bg-[#040714]/45 px-3.5 text-sm text-foreground placeholder:text-muted-foreground/55 transition-[border-color,box-shadow,background-color] duration-200 hover:border-[#94b2ff]/[0.18] hover:bg-[#040714]/60 focus:border-primary/50 focus:bg-[#040714]/78 focus:outline-none focus:ring-2 focus:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60";

export const authGoogleButtonClassName =
  "h-11 w-full rounded-xl border border-[#94b2ff]/[0.08] bg-[#0e1734]/46 text-sm font-medium text-foreground transition-[background-color,border-color,transform] duration-200 hover:-translate-y-px hover:border-[#94b2ff]/[0.2] hover:bg-[#142046]/62 active:translate-y-0";

export function GoogleMark() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.31-2.04 3.02l3.3 2.56c1.92-1.77 3.03-4.38 3.03-7.48 0-.72-.06-1.41-.19-2.08H12z"
      />
      <path
        fill="#4285F4"
        d="M12 22c2.7 0 4.96-.9 6.62-2.42l-3.3-2.56c-.9.61-2.05.97-3.32.97-2.55 0-4.71-1.72-5.48-4.04H3.11v2.64A9.99 9.99 0 0 0 12 22z"
      />
      <path
        fill="#FBBC05"
        d="M6.52 13.95A5.97 5.97 0 0 1 6.2 12c0-.68.12-1.33.32-1.95V7.41H3.11A9.99 9.99 0 0 0 2 12c0 1.61.39 3.14 1.11 4.59l3.41-2.64z"
      />
      <path
        fill="#34A853"
        d="M12 6.01c1.47 0 2.79.51 3.83 1.5l2.87-2.87C16.95 2.99 14.7 2 12 2a9.99 9.99 0 0 0-8.89 5.41l3.41 2.64C7.29 7.73 9.45 6.01 12 6.01z"
      />
    </svg>
  );
}

interface AuthGlassPanelProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Translucent Obsidian Glass auth form surface with whisper-soft blended edges
 * so the rotating Meridian horizon and orbital rings bleed smoothly behind it.
 *
 * The frosted backdrop sits on a dedicated sibling underlay isolated from form
 * input repaints to prevent Chromium Metal/Skia backdrop-filter partial-damage
 * artifacts over hardware-decoded background video.
 */
export function AuthGlassPanel({ children, className }: AuthGlassPanelProps) {
  return (
    <div
      className={cn(
        "relative isolate w-full max-w-[440px] rounded-2xl shadow-[0_28px_80px_-24px_rgba(2,5,18,0.85)]",
        className
      )}
    >
      {/* Dedicated frosted-glass backdrop underlay — isolated from form repaints */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl border border-[#94b2ff]/[0.06] bg-gradient-to-b from-[#0a122a]/54 via-[#070d20]/46 to-[#040714]/56 backdrop-blur-xl supports-[backdrop-filter]:bg-[#070d20]/44 [transform:translateZ(0)]"
      >
        {/* Whisper-soft optical crown glint matching Meridian atmosphere without a hard rim */}
        <div className="absolute left-1/2 top-0 h-px w-1/2 -translate-x-1/2 bg-gradient-to-r from-transparent via-primary/22 to-transparent" />
        <div
          className="absolute inset-x-0 top-0 h-24"
          style={{
            background:
              "radial-gradient(65% 85% at 50% 0%, rgba(132, 169, 255, 0.05) 0%, transparent 78%)",
          }}
        />
      </div>

      {/* Form content promoted onto its own clean GPU layer above the backdrop */}
      <div className="relative z-10 p-6 [transform:translateZ(0)] sm:p-8">
        {children}
      </div>
    </div>
  );
}

export function AuthCardFallback({ className }: { className?: string }) {
  return (
    <AuthGlassPanel
      className={cn("flex h-[430px] items-center justify-center", className)}
    >
      <Loader2 className="size-6 animate-spin text-primary" />
    </AuthGlassPanel>
  );
}

interface AuthHorizonShellProps {
  headlineStart: string;
  headlineAccent: string;
  subtitle: string;
  topActionHref: string;
  topActionLabel: string;
  children: React.ReactNode;
}

export function AuthHorizonShell({
  headlineStart,
  headlineAccent,
  subtitle,
  topActionHref,
  topActionLabel,
  children,
}: AuthHorizonShellProps) {
  return (
    <div className="dark relative isolate flex min-h-screen flex-col overflow-x-clip bg-[#040714] text-foreground">
      <SignInHorizonBackground />

      {/* Minimal Floating Top Bar matching Navbar rhythm */}
      <header className="relative z-20 w-full">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:h-20 sm:px-8">
          <Link
            href="/"
            aria-label={`${siteConfig.name} home`}
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-[#040714]"
          >
            <BrandMark />
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "h-9 gap-1.5 rounded-xl px-3 text-xs text-muted-foreground hover:text-foreground sm:text-sm"
              )}
            >
              <ArrowLeft className="size-3.5" strokeWidth={1.75} />
              <span>Back to home</span>
            </Link>
            <Link
              href={topActionHref}
              className="hidden h-9 items-center justify-center rounded-xl border border-[#94b2ff]/[0.12] bg-[#0d1633]/45 px-4 text-xs font-medium text-foreground backdrop-blur-md transition-colors hover:border-[#94b2ff]/[0.26] hover:bg-[#142046]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-[#040714] sm:inline-flex sm:text-sm"
            >
              {topActionLabel}
            </Link>
          </div>
        </div>
      </header>

      {/* Main Cinematic Stage — Editorial Left + Blended Obsidian Glass Panel Right */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-5 pb-10 pt-3 sm:px-8 sm:pb-12 sm:pt-4 lg:items-stretch lg:pb-12 lg:pt-6">
        <div className="grid w-full grid-cols-1 items-center gap-8 sm:gap-10 lg:grid-cols-[1fr_440px] lg:gap-16">
          {/* Left Editorial Column — anchored cleanly in upper-left dark sky above the rising luminous sphere */}
          <div className="mx-auto flex max-w-xl flex-col items-center text-center lg:mx-0 lg:self-start lg:items-start lg:pt-4 lg:text-left">
            <h1 className="text-balance text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-foreground drop-shadow-[0_4px_24px_rgba(4,7,20,0.85)] sm:text-4xl lg:text-[3.1rem] xl:text-[3.4rem]">
              {headlineStart}
              <br />
              <span className="text-horizon-emphasis">{headlineAccent}</span>
            </h1>

            <p className="mt-4 max-w-md text-balance text-sm leading-relaxed text-muted-foreground drop-shadow-[0_2px_14px_rgba(4,7,20,0.9)] sm:text-base">
              {subtitle}
            </p>
          </div>

          {/* Right Auth Form Panel */}
          <div className="flex w-full justify-center lg:justify-end">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
