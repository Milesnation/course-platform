import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ClosingCta() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <div className="surface-panel relative overflow-hidden rounded-3xl px-6 py-14 text-center sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-36"
            style={{
              background:
                "radial-gradient(56% 75% at 50% 0%, var(--horizon-glow) 0%, transparent 78%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 h-px w-1/2 -translate-x-1/2 bg-gradient-to-r from-transparent via-primary/70 to-transparent"
          />

          <div className="relative z-10 mx-auto max-w-lg">
            <h2 className="text-balance text-2xl font-semibold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-3xl">
              Start with a free preview
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              Watch a full lesson before you buy. No account required.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/courses"
                className={cn(
                  buttonVariants({ variant: "luminous", size: "lg" }),
                  "min-w-[168px]"
                )}
              >
                Browse Courses
                <ArrowRight className="size-4" strokeWidth={2} />
              </Link>
              <Link
                href="#pricing"
                className={cn(
                  buttonVariants({ variant: "glass", size: "lg" }),
                  "min-w-[144px]"
                )}
              >
                View Pricing
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
