"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export function FaqSection() {
  const [openId, setOpenId] = React.useState<string | null>(
    siteConfig.faqs[0].id
  );

  return (
    <section
      id="faq"
      className="border-t border-border bg-card/20 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <h2 className="text-center text-2xl font-semibold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-3xl">
          Frequently asked questions
        </h2>

        <div className="mt-10 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {siteConfig.faqs.map((faq) => {
            const isOpen = openId === faq.id;
            const panelId = `faq-panel-${faq.id}`;
            const triggerId = `faq-trigger-${faq.id}`;

            return (
              <div
                key={faq.id}
                className={cn(
                  "transition-colors duration-200",
                  isOpen && "bg-card-elevated/60"
                )}
              >
                <h3>
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenId(isOpen ? null : faq.id)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <span className="text-sm font-medium text-foreground sm:text-[0.96rem]">
                      {faq.question}
                    </span>
                    <Plus
                      aria-hidden="true"
                      className={cn(
                        "size-4 shrink-0 transition-transform duration-200",
                        isOpen
                          ? "rotate-45 text-primary"
                          : "text-muted-foreground"
                      )}
                      strokeWidth={1.75}
                    />
                  </button>
                </h3>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  className={cn(
                    "grid transition-[grid-template-rows,opacity] duration-250 ease-out",
                    isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="px-5 pb-5 pr-10 text-sm leading-relaxed text-muted-foreground sm:px-6 sm:pb-5">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
