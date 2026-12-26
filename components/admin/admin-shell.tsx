"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  LogOut,
  Shield,
  Users,
} from "lucide-react";
import { useDemoSession } from "@/components/demo-session-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandMark } from "@/components/ui/brand-mark";
import { UserAvatar } from "@/components/ui/user-avatar";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard, exact: true },
  { label: "Courses", href: "/admin/courses", icon: BookOpen, exact: false },
  { label: "Users", href: "/admin/users", icon: Users, exact: false },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useDemoSession();
  const [signingOut, setSigningOut] = React.useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground lg:flex-row">
      {/* Sidebar */}
      <aside className="flex w-full shrink-0 flex-col border-b border-border bg-card/45 lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <Link href="/" className="flex items-center gap-2">
            <BrandMark />
          </Link>
          <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/12 px-2 py-0.5 text-[10px] font-semibold text-primary">
            <Shield className="size-3" />
            Admin
          </span>
        </div>

        <nav
          aria-label="Admin navigation"
          className="flex flex-row items-center justify-between gap-1.5 p-3 lg:flex-1 lg:flex-col lg:items-stretch lg:justify-start"
        >
          <div className="flex flex-row gap-1.5 lg:flex-col">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary/14 text-foreground"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-4",
                      active ? "text-primary" : "text-muted-foreground"
                    )}
                    strokeWidth={1.75}
                  />
                  {item.label}
                </Link>
              );
            })}
          </div>

          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 lg:hidden cursor-pointer"
          >
            <LogOut className="size-3.5" />
            Sign out
          </button>
        </nav>

        <div className="hidden flex-col gap-3 border-t border-border p-4 lg:flex">
          {user && (
            <div className="flex items-center gap-2.5 px-1">
              <UserAvatar name={user.displayName} avatarUrl={user.avatarUrl} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-foreground">
                  {user.displayName}
                </p>
                <p className="truncate font-mono text-[10px] text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              View live site
              <ExternalLink className="size-3.5" />
            </Link>
            <ThemeToggle />
          </div>

          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background/60 px-3 py-2 text-xs font-medium text-destructive transition-colors hover:border-destructive/35 hover:bg-destructive/10 cursor-pointer disabled:opacity-50"
          >
            {signingOut ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <LogOut className="size-3.5" strokeWidth={1.75} />
            )}
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">{children}</main>
    </div>
  );
}
