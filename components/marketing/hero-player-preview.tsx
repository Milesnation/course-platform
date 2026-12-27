"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  Lock,
  Play,
  PlayCircle,
} from "lucide-react";
import { BrandMark } from "@/components/ui/brand-mark";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface PreviewLesson {
  id: string;
  section: string;
  title: string;
  duration: string;
  status: "completed" | "preview" | "locked";
  resumeAt: string;
  progressPct: number;
}

const PREVIEW_LESSONS: PreviewLesson[] = [
  {
    id: "schema-modeling",
    section: "Foundations",
    title: "Schema Design for Multi-Tier Entitlements",
    duration: "11:45",
    status: "completed",
    resumeAt: "11:45",
    progressPct: 100,
  },
  {
    id: "idempotent-webhooks",
    section: "Billing & Webhooks",
    title: "Designing Idempotent Polar Webhook Pipelines",
    duration: "14:20",
    status: "preview",
    resumeAt: "08:42",
    progressPct: 61,
  },
  {
    id: "signed-hls",
    section: "Billing & Webhooks",
    title: "Short-Lived Signed URLs for Adaptive HLS Video",
    duration: "16:08",
    status: "locked",
    resumeAt: "00:00",
    progressPct: 0,
  },
];

export function HeroPlayerPreview({
  previewHref = "/courses",
}: {
  previewHref?: string;
}) {
  const [selectedId, setSelectedId] = React.useState<string>(
    "idempotent-webhooks"
  );

  const activeLesson =
    PREVIEW_LESSONS.find((l) => l.id === selectedId) ?? PREVIEW_LESSONS[1];

  return (
    <div className="relative mx-auto mt-12 w-full max-w-5xl sm:mt-16 lg:mt-20">
      {/* Subtle outer frame rim echoing the floating app preview in landing-page-ref.png */}
      <div className="surface-panel panel-featured relative overflow-hidden rounded-2xl p-1.5 sm:p-2">
        <div className="overflow-hidden rounded-[0.875rem] border border-border bg-background/95">
          {/* Top app chrome bar */}
          <div className="flex items-center justify-between gap-4 border-b border-border bg-card/85 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-3 min-w-0">
              <BrandMark showWordmark={false} />
              <div className="h-4 w-px bg-border" />
              <div className="flex items-center gap-2 truncate text-xs text-muted-foreground">
                <span className="hidden sm:inline">Courses</span>
                <span className="hidden sm:inline opacity-40">/</span>
                <span className="truncate font-medium text-foreground">
                  Production Next.js &amp; Postgres Architecture
                </span>
              </div>
            </div>

            <div className="hidden items-center gap-2.5 shrink-0 sm:flex">
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                38% complete
              </span>
              <Progress value={38} className="w-24" />
            </div>
          </div>

          {/* Two-pane lesson player mockup */}
          <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr]">
            {/* Left Curriculum Sidebar */}
            <aside className="border-b border-border bg-card/45 p-3.5 lg:border-b-0 lg:border-r lg:p-4">
              <div className="mb-3 flex items-center justify-between px-1.5">
                <span className="text-xs font-semibold tracking-wide text-foreground">
                  Course Curriculum
                </span>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  1 / 28 done
                </span>
              </div>

              <div className="space-y-1.5">
                {PREVIEW_LESSONS.map((lesson) => {
                  const isSelected = lesson.id === activeLesson.id;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedId(lesson.id)}
                      className={cn(
                        "group flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isSelected
                          ? "border-border-strong bg-primary/10 text-foreground"
                          : "border-transparent text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                      )}
                    >
                      <span className="mt-0.5 shrink-0">
                        {lesson.status === "completed" ? (
                          <CheckCircle2
                            className="size-4 text-success"
                            strokeWidth={1.75}
                          />
                        ) : lesson.status === "preview" ? (
                          <PlayCircle
                            className="size-4 text-primary"
                            strokeWidth={1.75}
                          />
                        ) : (
                          <Lock
                            className="size-4 text-muted-foreground/70"
                            strokeWidth={1.75}
                          />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] text-muted-foreground/80">
                          {lesson.section}
                        </span>
                        <span className="mt-0.5 block truncate text-xs font-medium text-foreground">
                          {lesson.title}
                        </span>
                        <span className="mt-1 flex items-center gap-2">
                          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                            {lesson.duration}
                          </span>
                          {lesson.status === "preview" && (
                            <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                              Free Preview
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Main Lesson Stage (shown first on mobile for immediate visual clarity) */}
            <div className="order-first p-4 sm:p-5 lg:order-none">
              {/* 16:9 Video Stage */}
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-border bg-[#030612]">
                <Image
                  src="/images/course-fullstack.jpg"
                  alt="Course lesson video preview stage"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 720px"
                  className={cn(
                    "object-cover transition-all duration-300",
                    activeLesson.status === "locked"
                      ? "scale-[1.02] opacity-35 blur-[2px]"
                      : "opacity-80"
                  )}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#040714]/92 via-[#040714]/25 to-transparent" />

                {/* Center overlay: Play button or Locked state */}
                <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                  {activeLesson.status === "locked" ? (
                    <div className="flex max-w-xs flex-col items-center gap-2.5 rounded-2xl border border-border-strong bg-background/85 px-5 py-4 backdrop-blur-md">
                      <span className="flex size-10 items-center justify-center rounded-full border border-border-strong bg-secondary text-primary">
                        <Lock className="size-4" strokeWidth={1.75} />
                      </span>
                      <p className="text-sm font-semibold text-foreground">
                        Included with Course or All-Access
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Unlock this lesson with a $25 course purchase, $50/mo
                        plan, or $250 lifetime access.
                      </p>
                    </div>
                  ) : (
                    <Link
                      href={previewHref}
                      aria-label={`Watch free preview: ${activeLesson.title}`}
                      className="group/play flex flex-col items-center gap-2.5 rounded-2xl p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="btn-luminous flex size-14 items-center justify-center rounded-full">
                        <Play
                          aria-hidden="true"
                          className="ml-0.5 size-5 fill-current"
                          strokeWidth={1.75}
                        />
                      </span>
                      <span className="rounded-full border border-white/15 bg-black/55 px-3 py-1 font-mono text-[11px] text-white/90 backdrop-blur-md transition-colors group-hover/play:border-white/30">
                        {activeLesson.status === "completed"
                          ? "Completed · Rewatch in 1080p HLS"
                          : `Resume at ${activeLesson.resumeAt} · 1080p HLS`}
                      </span>
                    </Link>
                  )}
                </div>

                {/* Bottom playback scrub bar */}
                <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 px-4 py-3">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-[#84a9ff] transition-[width] duration-300"
                      style={{ width: `${activeLesson.progressPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-white/80">
                    {activeLesson.resumeAt} / {activeLesson.duration}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom fade blend so the showcase settles gracefully into the page */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-6 h-16 bg-gradient-to-t from-background via-background/80 to-transparent"
      />
    </div>
  );
}
