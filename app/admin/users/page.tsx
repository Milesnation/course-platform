"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronDown, ExternalLink, Search } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { getPublicCourseBySlug } from "@/lib/catalog-public";
import { MOCK_STUDENTS } from "@/lib/mock-students";
import { cn } from "@/lib/utils";

const TIERS = ["all", "lifetime", "monthly", "single", "free"] as const;

export default function AdminUsersPage() {
  const [query, setQuery] = React.useState("");
  const [tierFilter, setTierFilter] =
    React.useState<(typeof TIERS)[number]>("all");
  const [expandedId, setExpandedId] = React.useState<string | null>(
    MOCK_STUDENTS[1].id
  );

  const filtered = MOCK_STUDENTS.filter((student) => {
    const matchesTier = tierFilter === "all" || student.tier === tierFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      student.name.toLowerCase().includes(q) ||
      student.email.toLowerCase().includes(q);
    return matchesTier && matchesQuery;
  });

  return (
    <AdminShell>
      <div className="mx-auto max-w-5xl">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
            Users &amp; entitlements
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Read-only directory of students, active plans, and owned courses.
          </p>
        </div>

        {/* Search & Tier Filter */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-80">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.75}
            />
            <input
              type="search"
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
          {filtered.length === 0 ? (
            <p className="p-10 text-center text-sm text-muted-foreground">
              No students match your filter.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {filtered.map((student) => {
                const isOpen = expandedId === student.id;
                return (
                  <div key={student.id}>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : student.id)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-card-elevated/50 cursor-pointer"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="relative size-9 shrink-0 overflow-hidden rounded-full border border-border bg-secondary">
                          <Image
                            src={student.avatar}
                            alt={student.name}
                            fill
                            sizes="36px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {student.name}
                          </p>
                          <p className="truncate font-mono text-xs text-muted-foreground">
                            {student.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <Badge
                          variant={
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
                            ? `${student.ownedCourseSlugs.length} Courses`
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
                                  : "No recurring plan"}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">
                              Lessons completed
                            </p>
                            <p className="mt-0.5 font-mono font-medium text-foreground">
                              {student.completedLessonsCount} lessons
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-muted-foreground mr-1">
                              Access:
                            </span>
                            {student.ownedCourseSlugs.length === 0 ? (
                              <span className="text-muted-foreground">
                                Free previews only
                              </span>
                            ) : student.tier === "lifetime" ||
                              student.tier === "monthly" ? (
                              <Badge variant="outline" className="text-[11px]">
                                All published courses
                              </Badge>
                            ) : (
                              student.ownedCourseSlugs.map((slug) => (
                                <Badge
                                  key={slug}
                                  variant="outline"
                                  className="text-[11px]"
                                >
                                  {getPublicCourseBySlug(slug)?.title ?? slug}
                                </Badge>
                              ))
                            )}
                          </div>

                          <a
                            href="https://polar.sh"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                          >
                            Open in Polar
                            <ExternalLink className="size-3.5" />
                          </a>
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
