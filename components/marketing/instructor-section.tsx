import Image from "next/image";
import { CheckCircle2 } from "lucide-react";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { siteConfig } from "@/config/site";

export function InstructorSection() {
  const { instructor } = siteConfig;

  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SpotlightCard className="p-7 sm:p-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[220px_1fr] lg:items-center lg:gap-10">
            {/* Instructor identity */}
            <div className="flex flex-row items-center gap-4 lg:flex-col lg:items-start">
              <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border-strong bg-black sm:size-24">
                {instructor.avatar ? (
                  <Image
                    src={instructor.avatar}
                    alt={instructor.name}
                    fill
                    sizes="96px"
                    className="object-cover object-[50%_22%]"
                  />
                ) : (
                  <span className="font-mono text-lg font-semibold tracking-wider text-primary">
                    {instructor.initials}
                  </span>
                )}
              </div>

              <div>
                <p className="text-base font-semibold text-foreground">
                  {instructor.name}
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {instructor.role}
                </p>
              </div>
            </div>

            {/* Bio & standards */}
            <div>
              <h2 className="text-2xl font-semibold leading-[1.18] tracking-[-0.025em] text-foreground sm:text-[1.75rem]">
                {instructor.headline}
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[0.95rem]">
                {instructor.bio}
              </p>

              <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-2.5 border-t border-border pt-5">
                {instructor.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2 text-xs font-medium text-foreground/90 sm:text-[13px]"
                  >
                    <CheckCircle2
                      className="size-4 shrink-0 text-primary"
                      strokeWidth={1.75}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </SpotlightCard>
      </div>
    </section>
  );
}
