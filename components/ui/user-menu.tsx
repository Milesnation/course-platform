"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  ChevronDown,
  LayoutDashboard,
  Loader2,
  LogOut,
  Settings,
  Shield,
} from "lucide-react";
import { useDemoSession } from "@/components/demo-session-provider";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/ui/user-avatar";
import { cn } from "@/lib/utils";

interface UserMenuProps {
  /** Show display name beside avatar on wider screens */
  showName?: boolean;
  /** Align dropdown menu edge */
  align?: "left" | "right";
}

export function UserMenu({ showName = false, align = "right" }: UserMenuProps) {
  const router = useRouter();
  const { user, signOut } = useDemoSession();
  const [open, setOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!user) return null;

  const isAdmin = user.role === "admin";

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    setOpen(false);
    router.push("/");
    router.refresh();
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Open profile menu for ${user.displayName}`}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "inline-flex items-center gap-2 rounded-full border border-transparent p-0.5 pr-2 transition-colors hover:border-border hover:bg-secondary/60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          open && "border-border-strong bg-secondary/70"
        )}
      >
        <UserAvatar name={user.displayName} avatarUrl={user.avatarUrl} />
        {showName && (
          <span className="hidden max-w-[130px] truncate text-xs font-medium text-foreground lg:inline">
            {user.displayName}
          </span>
        )}
        <ChevronDown
          className={cn(
            "size-3.5 text-muted-foreground transition-transform duration-200",
            open && "rotate-180"
          )}
          strokeWidth={1.75}
        />
      </button>

      {open && (
        <div
          role="menu"
          className={cn(
            "absolute top-12 z-50 w-60 overflow-hidden rounded-2xl border border-border-strong bg-popover p-1.5 text-popover-foreground shadow-xl",
            align === "right" ? "right-0" : "left-0"
          )}
        >
          {/* User identity header */}
          <div className="border-b border-border px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold text-foreground">
                {user.displayName}
              </p>
              {isAdmin && (
                <Badge variant="preview" className="px-2 py-0 text-[10px]">
                  Admin
                </Badge>
              )}
            </div>
            <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
              {user.email}
            </p>
          </div>

          {/* Navigation links */}
          <div className="py-1">
            <Link
              href="/dashboard"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
            >
              <LayoutDashboard
                className="size-3.5 text-muted-foreground"
                strokeWidth={1.75}
              />
              Dashboard
            </Link>
            <Link
              href="/courses"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
            >
              <BookOpen
                className="size-3.5 text-muted-foreground"
                strokeWidth={1.75}
              />
              All Courses
            </Link>
            <Link
              href="/account"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
            >
              <Settings
                className="size-3.5 text-muted-foreground"
                strokeWidth={1.75}
              />
              Account settings
            </Link>
            {isAdmin && (
              <Link
                href="/admin/courses"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-secondary"
              >
                <Shield className="size-3.5" strokeWidth={1.75} />
                Admin Studio
              </Link>
            )}
          </div>

          {/* Sign out */}
          <div className="border-t border-border pt-1">
            <button
              type="button"
              role="menuitem"
              disabled={signingOut}
              onClick={handleSignOut}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 cursor-pointer disabled:opacity-50"
            >
              {signingOut ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <LogOut className="size-3.5" strokeWidth={1.75} />
              )}
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
