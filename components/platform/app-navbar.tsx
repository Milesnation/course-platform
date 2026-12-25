"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shield } from "lucide-react";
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

  const isAdmin = user?.role === "admin";
  const navLinks = !user
    ? PUBLIC_LINKS
    : isAdmin
      ? [...STUDENT_LINKS, { label: "Admin", href: "/admin/courses" }]
      : STUDENT_LINKS;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex items-center gap-7">
          <Link
            href="/"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                (item.href !== "/" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                  )}
                >
                  {item.label === "Admin" && (
                    <Shield
                      className="size-3.5 text-primary"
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
            <div className="flex items-center gap-2">
              <Link
                href="/sign-in"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "hidden sm:inline-flex"
                )}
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
        </div>
      </div>
    </header>
  );
}
