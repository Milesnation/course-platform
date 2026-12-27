import { CheckCircle2, FileCode2, Gauge } from "lucide-react";

const PILLARS = [
  {
    icon: Gauge,
    title: "Adaptive HD & instant resume",
    description:
      "Stream smoothly in up to 1080p HLS with seek thumbnails, speed controls, and automatic resume at the exact second you paused.",
  },
  {
    icon: FileCode2,
    title: "Notes & downloadable code",
    description:
      "Every lesson pairs video with structured Markdown guides, copyable code snippets, and private starter files right below the player.",
  },
  {
    icon: CheckCircle2,
    title: "Quiet, persistent progress",
    description:
      "Pick up across devices with automatic completion at 90% and manual toggles—without streaks, badges, or distracting popups.",
  },
] as const;

export function PlatformExperience() {
  return (
    <section
      id="experience"
      className="relative border-y border-border bg-card/20 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="max-w-xl">
          <h2 className="text-2xl font-semibold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-3xl">
            Built for focus
          </h2>
          <p className="mt-2.5 text-base leading-relaxed text-muted-foreground">
            Fast video, clean notes, and zero distractions.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 divide-y divide-border border-y border-border lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="py-7 lg:px-8 lg:py-8 lg:first:pl-0 lg:last:pr-0"
              >
                <div className="flex items-center gap-2.5">
                  <Icon
                    className="size-4 shrink-0 text-primary"
                    aria-hidden="true"
                    strokeWidth={1.75}
                  />
                  <h3 className="text-base font-semibold tracking-[-0.015em] text-foreground sm:text-[1.05rem]">
                    {pillar.title}
                  </h3>
                </div>
                <p className="mt-3 max-w-[38ch] text-sm leading-relaxed text-muted-foreground">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
