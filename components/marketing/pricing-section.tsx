"use client";

import * as React from "react";
import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import { useDemoSession } from "@/components/demo-session-provider";
import { CheckoutButton } from "@/components/platform/checkout-button";
import { Badge } from "@/components/ui/badge";
import { BorderBeam } from "@/components/ui/border-beam";
import { buttonVariants } from "@/components/ui/button";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export function PricingSection() {
  const { accessMode } = useDemoSession();
  const [showBenefits, setShowBenefits] = React.useState(false);
  const [checkoutError, setCheckoutError] = React.useState<string | null>(null);

  const hasLifetime = accessMode === "lifetime" || accessMode === "admin";
  const hasMonthly = accessMode === "monthly";

  return (
    <section id="pricing" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="mx-auto max-w-xl text-center">
          <h2 className="text-2xl font-semibold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-3xl">
            Simple, transparent pricing
          </h2>
          <p className="mt-2 text-base text-muted-foreground">
            Buy one course or unlock the entire catalog.
          </p>
        </div>

        {checkoutError && (
          <div
            role="alert"
            className="mx-auto mt-6 flex max-w-xl items-center justify-between gap-3 rounded-xl border border-destructive/35 bg-destructive/10 px-4 py-2.5 text-xs text-destructive"
          >
            <span>{checkoutError}</span>
            <button
              type="button"
              onClick={() => setCheckoutError(null)}
              className="shrink-0 font-medium underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-stretch">
          {siteConfig.pricingTiers.map((tier) => {
            const isAlreadyCovered =
              hasLifetime || (hasMonthly && tier.id !== "lifetime");

            return (
              <SpotlightCard
                key={tier.id}
                className={cn(
                  "flex flex-col",
                  tier.featured && "panel-featured"
                )}
              >
                {tier.featured && <BorderBeam durationSeconds={10} />}
                <div className="flex h-full flex-col">
                  <CardHeader className="pb-5">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-base sm:text-[1.05rem]">
                        {tier.name}
                      </CardTitle>
                      {tier.badge && (
                        <Badge variant="preview" className="text-[11px]">
                          {tier.badge}
                        </Badge>
                      )}
                    </div>

                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="font-mono text-4xl font-semibold tracking-tight tabular-nums text-foreground">
                        {tier.priceLabel}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {tier.cadence}
                      </span>
                    </div>
                  </CardHeader>

                  <CardContent className="pb-6 pt-0">
                    {isAlreadyCovered ? (
                      <Link
                        href="/dashboard"
                        className={cn(
                          buttonVariants({
                            variant: "secondary",
                            size: "lg",
                          }),
                          "w-full"
                        )}
                      >
                        {hasLifetime
                          ? "Included in Your Access"
                          : "Active on Your Plan"}
                      </Link>
                    ) : tier.id === "single" ? (
                      <Link
                        href="/courses"
                        className={cn(
                          buttonVariants({
                            variant: tier.featured ? "luminous" : "glass",
                            size: "lg",
                          }),
                          "w-full"
                        )}
                      >
                        {tier.ctaLabel}
                      </Link>
                    ) : (
                      <CheckoutButton
                        plan={tier.id}
                        variant={tier.featured ? "luminous" : "glass"}
                        size="lg"
                        className="w-full"
                        onError={setCheckoutError}
                      >
                        {hasMonthly && tier.id === "lifetime"
                          ? "Upgrade to Lifetime"
                          : tier.ctaLabel}
                      </CheckoutButton>
                    )}

                    <div
                      id={`pricing-benefits-${tier.id}`}
                      aria-hidden={!showBenefits}
                      className={cn(
                        "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                        showBenefits
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      )}
                    >
                      <div className="overflow-hidden">
                        <ul className="mt-6 space-y-2.5 border-t border-border pt-5 text-sm text-foreground/90">
                          {tier.features.map((feature) => (
                            <li
                              key={feature}
                              className="flex items-start gap-2.5"
                            >
                              <Check
                                className={cn(
                                  "mt-0.5 size-4 shrink-0",
                                  tier.featured
                                    ? "text-primary"
                                    : "text-success"
                                )}
                                strokeWidth={2}
                              />
                              <span className="leading-snug">{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </div>
              </SpotlightCard>
            );
          })}
        </div>

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            aria-expanded={showBenefits}
            aria-controls={siteConfig.pricingTiers
              .map((t) => `pricing-benefits-${t.id}`)
              .join(" ")}
            onClick={() => setShowBenefits((prev) => !prev)}
            className="btn-glass inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <span>
              {showBenefits ? "Hide plan benefits" : "See all plan benefits"}
            </span>
            <ChevronDown
              className={cn(
                "size-4 text-primary transition-transform duration-300 ease-out",
                showBenefits && "rotate-180"
              )}
              strokeWidth={2}
            />
          </button>
        </div>
      </div>
    </section>
  );
}
