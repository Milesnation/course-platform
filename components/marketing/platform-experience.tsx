"use client";

import * as React from "react";
import {
  CheckCircle2,
  Download,
  FileCode2,
  FileText,
  Gauge,
  Play,
  ShieldCheck,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { cn } from "@/lib/utils";

const BITRATES = ["1080p", "720p", "480p", "Auto"] as const;

export function PlatformExperience() {
  const [selectedBitrate, setSelectedBitrate] =
    React.useState<(typeof BITRATES)[number]>("1080p");

  return (
    <section
      id="experience"
      className="relative border-y border-border bg-card/25 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="max-w-xl">
          <h2 className="text-2xl font-semibold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-3xl">
            Built for focus
          </h2>
          <p className="mt-2 text-base text-muted-foreground">
            Fast video, clean notes, and zero distractions.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Tile 1: Adaptive HD & Instant Resume */}
          <SpotlightCard className="lg:col-span-7">
            <div className="flex h-full flex-col justify-between gap-8 p-6 sm:p-7">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="flex size-9 items-center justify-center rounded-xl border border-border-strong bg-secondary text-primary">
                    <Gauge className="size-4" strokeWidth={1.75} />
                  </span>
                  <div className="flex items-center gap-1 rounded-lg border border-border bg-background/70 p-1">
                    {BITRATES.map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setSelectedBitrate(rate)}
                        className={cn(
                          "rounded-md px-2 py-0.5 font-mono text-[11px] transition-colors cursor-pointer",
                          selectedBitrate === rate
                            ? "bg-primary/18 text-primary font-semibold"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {rate}
                      </button>
                    ))}
                  </div>
                </div>

                <h3 className="mt-5 text-lg font-semibold tracking-[-0.015em] text-foreground">
                  Adaptive HD &amp; instant resume
                </h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Pick up at the exact second you left off.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-2 font-medium text-foreground">
                    <Play className="size-3 fill-current text-primary" />
                    Idempotent Webhooks
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    {selectedBitrate} · 08:42 / 14:20
                  </span>
                </div>
                <Progress value={61} className="mt-3 h-1.5" />
              </div>
            </div>
          </SpotlightCard>

          {/* Tile 2: Written Guides & Downloads */}
          <SpotlightCard className="lg:col-span-5">
            <div className="flex h-full flex-col justify-between gap-8 p-6 sm:p-7">
              <div>
                <span className="flex size-9 items-center justify-center rounded-xl border border-border-strong bg-secondary text-primary">
                  <FileCode2 className="size-4" strokeWidth={1.75} />
                </span>
                <h3 className="mt-5 text-lg font-semibold tracking-[-0.015em] text-foreground">
                  Notes &amp; source code
                </h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Markdown guides and downloadable files under every lesson.
                </p>
              </div>

              <div className="divide-y divide-border rounded-xl border border-border bg-background/60">
                <div className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-2 font-mono text-foreground">
                    <FileCode2 className="size-3.5 text-primary" strokeWidth={1.75} />
                    starter-repo.zip
                  </span>
                  <Download className="size-3.5 text-muted-foreground" strokeWidth={1.75} />
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-2 font-mono text-foreground">
                    <FileText className="size-3.5 text-primary" strokeWidth={1.75} />
                    architecture-slides.pdf
                  </span>
                  <Download className="size-3.5 text-muted-foreground" strokeWidth={1.75} />
                </div>
              </div>
            </div>
          </SpotlightCard>

          {/* Tile 3: Live Progress */}
          <SpotlightCard className="lg:col-span-5">
            <div className="flex h-full flex-col justify-between gap-8 p-6 sm:p-7">
              <div>
                <span className="flex size-9 items-center justify-center rounded-xl border border-border-strong bg-secondary text-primary">
                  <CheckCircle2 className="size-4" strokeWidth={1.75} />
                </span>
                <h3 className="mt-5 text-lg font-semibold tracking-[-0.015em] text-foreground">
                  Clear course progress
                </h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Continue watching where you stopped, without streaks or noise.
                </p>
              </div>

              <div className="space-y-4">
                {[
                  { name: "Next.js & Postgres Architecture", pct: 74 },
                  { name: "Design Systems in Code", pct: 100 },
                ].map((item) => (
                  <div key={item.name} className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-foreground">
                        {item.name}
                      </span>
                      <span
                        className={cn(
                          "font-mono text-[11px] tabular-nums",
                          item.pct === 100
                            ? "text-success"
                            : "text-muted-foreground"
                        )}
                      >
                        {item.pct}%
                      </span>
                    </div>
                    <Progress value={item.pct} />
                  </div>
                ))}
              </div>
            </div>
          </SpotlightCard>

          {/* Tile 4: Flexible Access */}
          <SpotlightCard className="lg:col-span-7">
            <div className="flex h-full flex-col justify-between gap-8 p-6 sm:p-7">
              <div>
                <span className="flex size-9 items-center justify-center rounded-xl border border-border-strong bg-secondary text-primary">
                  <ShieldCheck className="size-4" strokeWidth={1.75} />
                </span>
                <h3 className="mt-5 text-lg font-semibold tracking-[-0.015em] text-foreground">
                  Flexible, transparent access
                </h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Preview free. Buy one course, subscribe monthly, or unlock
                  everything for life.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-border pt-5 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Free previews
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Watch before signing up
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Cancel anytime
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Keep access through period end
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Seamless upgrades
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Lifetime auto-cancels monthly
                  </p>
                </div>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
}
