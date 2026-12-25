import Link from "next/link";
import { BrandMark } from "@/components/ui/brand-mark";
import { siteConfig } from "@/config/site";

export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.5fr_1fr_1fr]">
          <div className="max-w-xs">
            <BrandMark />
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {siteConfig.tagline}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground">
              Platform
            </p>
            <ul className="mt-3.5 space-y-2 text-sm text-muted-foreground">
              {siteConfig.navLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-foreground"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground">
              Plans
            </p>
            <ul className="mt-3.5 space-y-2 text-sm text-muted-foreground">
              <li>
                <Link
                  href="#courses"
                  className="transition-colors hover:text-foreground"
                >
                  Single Course · $25
                </Link>
              </li>
              <li>
                <Link
                  href="#pricing"
                  className="transition-colors hover:text-foreground"
                >
                  Monthly All-Access · $50/mo
                </Link>
              </li>
              <li>
                <Link
                  href="#pricing"
                  className="transition-colors hover:text-foreground"
                >
                  Lifetime All-Access · $250
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 text-xs text-muted-foreground">
          &copy; 2026 {siteConfig.name}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
