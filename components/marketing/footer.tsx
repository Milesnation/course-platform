import Link from "next/link";
import { FooterCompanion } from "@/components/marketing/footer-companion";
import { BrandMark } from "@/components/ui/brand-mark";
import { siteConfig } from "@/config/site";

export function Footer() {
  return (
    <footer className="dark relative isolate overflow-hidden border-t border-white/10 bg-[#040714] text-[#f1f5ff]">
      <FooterCompanion />

      {/* Subtle Obsidian Horizon top edge shimmer matching the hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#84a9ff]/35 to-transparent"
      />

      <div className="relative mx-auto flex min-h-[690px] max-w-6xl flex-col justify-between px-5 pt-12 pb-6 sm:min-h-[720px] sm:px-8 lg:min-h-[600px] lg:pt-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[2.3fr_0.8fr_1fr] lg:items-start">
          {/* Left: Brand + Tagline floating cleanly above the full-bleed companion scene */}
          <div className="max-w-[230px]">
            <BrandMark />
            <p className="mt-3 text-sm leading-relaxed text-[#9db0d4] drop-shadow-[0_2px_10px_rgba(4,7,20,0.85)]">
              {siteConfig.tagline}
            </p>
          </div>

          {/* Original Platform & Plans columns only — no filler links */}
          <div className="grid grid-cols-2 gap-8 lg:contents">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#f1f5ff]">
                Platform
              </p>
              <ul className="mt-3.5 space-y-2.5 text-sm text-[#9db0d4]">
                {siteConfig.navLinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href.startsWith("#") ? `/${item.href}` : item.href}
                      className="transition-colors hover:text-[#f1f5ff]"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#f1f5ff]">
                Plans
              </p>
              <ul className="mt-3.5 space-y-2.5 text-sm text-[#9db0d4]">
                <li>
                  <Link
                    href="/courses"
                    className="transition-colors hover:text-[#f1f5ff]"
                  >
                    Single Course · $25
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#pricing"
                    className="transition-colors hover:text-[#f1f5ff]"
                  >
                    Monthly All-Access · $50/mo
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#pricing"
                    className="transition-colors hover:text-[#f1f5ff]"
                  >
                    Lifetime All-Access · $250
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-auto border-t border-white/10 pt-6 text-xs text-[#8fa4cc]">
          &copy; 2026 {siteConfig.name}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
