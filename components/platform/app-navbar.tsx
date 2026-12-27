"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Shield, X } from "lucide-react";
import { useDemoSession } from "@/components/demo-session-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandMark } from "@/components/ui/brand-mark";
import { buttonVariants } from "@/components/ui/button";
import { UserMenu } from "@/components/ui/user-menu";
import { type DemoAccessMode } from "@/lib/catalog-public";
import { cn } from "@/lib/utils";

const ACCESS_LABELS: Record<DemoAccessMode, string> = {
  visitor: "Visitor (Free)",
  single: "Single Course",
  monthly: "Monthly",
  lifetime: "Lifetime",
  admin: "Admin",
};

const PUBLIC_LINKS = [
  { label: "Courses", href: "/courses" },
  { label: "Pricing", href: "/#pricing" },
];

const STUDENT_LINKS = [
  { label: "Courses", href: "/courses" },
  { label: "Dashboard", href: "/dashboard" },
  { label: "Account", href: "/account" },
];

export function AppNavbar() {
  const pathname = usePathname();
  const { user, accessMode, setAccessMode } = useDemoSession();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const isAdmin = user?.role === "admin";
  const navLinks = !user
    ? PUBLIC_LINKS
    : isAdmin
      ? [...STUDENT_LINKS, { label: "Admin", href: "/admin" }]
      : STUDENT_LINKS;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex items-center gap-7">
          <Link
            href="/"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <BrandMark />
          </Link>

          <nav
            aria-label="Platform"
            className="hidden items-center gap-1 md:flex"
          >
            {navLinks.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/" &&
                  !item.href.startsWith("/#") &&
                  pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    active
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                  )}
                >
                  {item.label === "Admin" && (
                    <Shield
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                      strokeWidth={1.75}
                    />
                  )}
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Tier preview switcher visible only to admins */}
          {isAdmin && (
            <label className="hidden items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-xs sm:inline-flex">
              <span className="text-muted-foreground">Tier:</span>
              <select
                aria-label="Preview access tier"
                value={accessMode}
                onChange={(e) =>
                  setAccessMode(e.target.value as DemoAccessMode)
                }
                className="bg-transparent font-medium text-foreground focus:outline-none cursor-pointer"
              >
                {(Object.keys(ACCESS_LABELS) as DemoAccessMode[]).map((mode) => (
                  <option
                    key={mode}
                    value={mode}
                    className="bg-popover text-popover-foreground"
                  >
                    {ACCESS_LABELS[mode]}
                  </option>
                ))}
              </select>
            </label>
          )}

          <ThemeToggle />

          {user ? (
            <UserMenu showName />
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/sign-in"
                className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className={cn(
                  buttonVariants({ variant: "solid", size: "sm" }),
                  "h-9 rounded-xl px-4"
                )}
              >
                Get Started
              </Link>
            </div>
          )}

          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-platform-nav"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex size-11 items-center justify-center rounded-xl border border-border bg-card/80 text-foreground transition-colors hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="size-5" aria-hidden="true" strokeWidth={1.75} />
            ) : (
              <Menu className="size-5" aria-hidden="true" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-platform-nav"
          className="border-t border-border bg-background/95 px-5 pb-6 pt-4 backdrop-blur-xl md:hidden"
        >
          <nav aria-label="Mobile platform" className="flex flex-col gap-1">
            {navLinks.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/" &&
                  !item.href.startsWith("/#") &&
                  pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-secondary text-foreground"
                      : "text-foreground/85 hover:bg-secondary/60 hover:text-foreground"
                  )}
                >
                  {item.label === "Admin" && (
                    <Shield
                      className="size-4 text-primary"
                      aria-hidden="true"
                      strokeWidth={1.75}
                    />
                  )}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {!user && (
            <div className="mt-4 flex flex-col gap-2.5 border-t border-border pt-4">
              <Link
                href="/sign-in"
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  buttonVariants({ variant: "outline", size: "default" }),
                  "min-h-11 w-full"
                )}
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  buttonVariants({ variant: "luminous", size: "default" }),
                  "min-h-11 w-full"
                )}
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
