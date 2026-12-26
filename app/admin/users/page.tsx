"use client";

import * as React from "react";
import { ChevronDown, ExternalLink, Loader2, Search } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { AdminUserDirectoryItem } from "@/lib/admin-courses";
import { cn } from "@/lib/utils";

const TIERS = ["all", "admin", "lifetime", "monthly", "single", "free"] as const;

export default function AdminUsersPage() {
  const [users, setUsers] = React.useState<AdminUserDirectoryItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");
  const [tierFilter, setTierFilter] =
    React.useState<(typeof TIERS)[number]>("all");
  const [expandedId, setExpandedId] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/admin/users", { cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          users?: AdminUserDirectoryItem[];
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error || "Could not load users.");
        }
        return data.users ?? [];
      })
      .then((list) => {
        if (!active) return;
        setUsers(list);
        if (list[0]) setExpandedId(list[0].id);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load users directory."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((user) => {
      const matchesTier = tierFilter === "all" || user.tier === tierFilter;
      const matchesQuery =
        !q ||
        user.displayName.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q);
      return matchesTier && matchesQuery;
    });
  }, [users, tierFilter, query]);

  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-3xl">
            Users &amp; entitlements
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Live directory of registered accounts, active access tiers, and
            lesson completion counts from Neon Postgres.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-destructive/35 bg-destructive/10 px-4 py-2.5 text-xs font-medium text-destructive"
          >
            {error}
          </div>
        )}

        {/* Search & Tier Filter */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-80">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.75}
            />
            <input
              type="search"
              aria-label="Search users by name or email"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or email..."
              className="h-10 w-full rounded-xl border border-input bg-card pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-border-strong focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {TIERS.map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors cursor-pointer",
                  tierFilter === tier
                    ? "border-border-strong bg-primary/15 text-primary"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                {tier === "single" ? "Single Course" : tier}
              </button>
            ))}
          </div>
        </div>

        {/* Expandable Student Table */}
        <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="size-6 animate-spin text-primary" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="p-10 text-center text-sm text-muted-foreground">
              No users match your filter.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {filtered.map((student) => {
                const isOpen = expandedId === student.id;
                return (
                  <div key={student.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setExpandedId(isOpen ? null : student.id)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-card-elevated/50 cursor-pointer"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <UserAvatar
                          name={student.displayName}
                          avatarUrl={student.avatarUrl}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {student.displayName}
                          </p>
                          <p className="truncate font-mono text-xs text-muted-foreground">
                            {student.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <Badge
                          variant={
                            student.tier === "admin" ||
                            student.tier === "lifetime"
                              ? "preview"
                              : student.tier === "monthly"
                                ? student.subscriptionStatus ===
                                  "canceled_at_period_end"
                                  ? "warning"
                                  : "success"
                                : student.tier === "single"
                                  ? "secondary"
                                  : "outline"
                          }
                          className="text-[11px] capitalize"
                        >
                          {student.tier === "single"
                            ? `${student.ownedCourses.length} Course${student.ownedCourses.length === 1 ? "" : "s"}`
                            : student.subscriptionStatus ===
                                "canceled_at_period_end"
                              ? "Monthly (Canceling)"
                              : student.tier}
                        </Badge>
                        <ChevronDown
                          className={cn(
                            "size-4 text-muted-foreground transition-transform duration-200",
                            isOpen && "rotate-180"
                          )}
                        />
                      </div>
                    </button>

                    {isOpen && (
                      <div className="border-t border-border bg-background/50 px-5 py-4 text-xs">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                          <div>
                            <p className="text-muted-foreground">Joined</p>
                            <p className="mt-0.5 font-medium text-foreground">
                              {student.joinedAt}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">
                              Subscription / Renewal
                            </p>
                            <p className="mt-0.5 font-medium text-foreground">
                              {student.currentPeriodEnd
                                ? `${
                                    student.subscriptionStatus ===
                                    "canceled_at_period_end"
                                      ? "Ends"
                                      : "Renews"
                                  } ${student.currentPeriodEnd}`
                                : student.tier === "lifetime"
                                  ? "Never expires"
                                  : student.tier === "admin"
                                    ? "Instructor full access"
                                    : "No recurring plan"}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">
                              Lessons completed
                            </p>
                            <p className="mt-0.5 font-mono font-medium tabular-nums text-foreground">
                              {student.completedLessonsCount} lessons
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="mr-1 text-muted-foreground">
                              Access:
                            </span>
                            {student.tier === "admin" ||
                            student.tier === "lifetime" ||
                            student.tier === "monthly" ? (
                              <Badge variant="outline" className="text-[11px]">
                                All published courses
                              </Badge>
                            ) : student.ownedCourses.length === 0 ? (
                              <span className="text-muted-foreground">
                                Free previews only
                              </span>
                            ) : (
                              student.ownedCourses.map((course) => (
                                <Badge
                                  key={course.slug}
                                  variant="outline"
                                  className="text-[11px]"
                                >
                                  {course.title}
                                </Badge>
                              ))
                            )}
                          </div>

                          {student.polarCustomerId && (
                            <a
                              href="https://polar.sh"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                            >
                              Polar ({student.polarCustomerId})
                              <ExternalLink className="size-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
