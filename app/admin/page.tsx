import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Edit3,
  Film,
  Layers,
  Loader2,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatUsd } from "@/config/site";
import { getAdminOverviewFromDb } from "@/lib/admin-courses";
import { requireAdmin } from "@/lib/auth/server";
import { cn } from "@/lib/utils";

async function AdminOverviewContent() {
  await requireAdmin();
  const { stats, integrations, recentCourses } = await getAdminOverviewFromDb();

  const kpis = [
    {
      label: "Published courses",
      value: `${stats.publishedCourses}`,
      detail: `${stats.totalCourses} total · ${stats.draftCourses} draft${stats.draftCourses === 1 ? "" : "s"}`,
      icon: BookOpen,
    },
    {
      label: "Curriculum lessons",
      value: `${stats.totalLessons}`,
      detail: `Across ${stats.totalSections} sections`,
      icon: Layers,
    },
    {
      label: "Registered accounts",
      value: `${stats.totalUsers}`,
      detail: "Synced with Neon Auth",
      icon: Users,
    },
    {
      label: "Active enrollments",
      value: `${stats.activeEntitlements}`,
      detail: "Single, monthly & lifetime",
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-3xl">
            Admin Studio
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create courses, upload protected videos and files via ImageKit, and
            manage publishing status.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/courses"
            className={cn(
              buttonVariants({ variant: "secondary", size: "default" })
            )}
          >
            All courses
          </Link>
          <Link
            href="/admin/courses?new=1"
            className={cn(
              buttonVariants({ variant: "luminous", size: "default" })
            )}
          >
            <Plus className="size-4" />
            New course
          </Link>
        </div>
      </div>

      {/* Live Metrics Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="surface-panel">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    {item.label}
                  </span>
                  <Icon
                    className="size-4 text-primary"
                    strokeWidth={1.75}
                  />
                </div>
                <p className="mt-3 font-mono text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                  {item.value}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.detail}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Main Content Grid: Recent Courses + Infrastructure & Media Status */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
            <CardTitle className="text-base">Recent courses</CardTitle>
            <Link
              href="/admin/courses"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:opacity-80"
            >
              Manage all
              <ArrowRight className="size-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {recentCourses.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-medium text-foreground">
                  No courses yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Create your first course and upload cover art and lesson
                  videos via ImageKit.
                </p>
                <Link
                  href="/admin/courses?new=1"
                  className={cn(
                    buttonVariants({ variant: "luminous", size: "sm" }),
                    "mt-4"
                  )}
                >
                  <Plus className="size-3.5" />
                  Create course
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recentCourses.map((course) => (
                  <div
                    key={course.id}
                    className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-card-elevated/40 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                        <Image
                          src={course.thumbnailUrl}
                          alt={course.title}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {course.title}
                          </p>
                          <Badge
                            variant={
                              course.status === "published"
                                ? "success"
                                : course.status === "draft"
                                  ? "warning"
                                  : "secondary"
                            }
                            className="text-[10px] capitalize"
                          >
                            {course.status}
                          </Badge>
                        </div>
                        <p className="mt-0.5 font-mono text-xs tabular-nums text-muted-foreground">
                          {course.lessonCount} lessons ·{" "}
                          {formatUsd(course.priceCents)} · {course.ordersCount}{" "}
                          orders
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/admin/courses/${course.id}`}
                      className={cn(
                        buttonVariants({ variant: "secondary", size: "sm" }),
                        "shrink-0 self-start sm:self-center"
                      )}
                    >
                      <Edit3 className="size-3.5" />
                      Edit
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Infrastructure & Media Pipeline Status */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Media &amp; services</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/50 px-3.5 py-2.5">
                <span className="inline-flex items-center gap-2 font-medium text-foreground">
                  <Film className="size-3.5 text-primary" />
                  ImageKit Uploads
                </span>
                <Badge
                  variant={
                    integrations.imageKitConfigured ? "success" : "warning"
                  }
                  className="text-[10px]"
                >
                  {integrations.imageKitConfigured ? "Connected" : "Missing keys"}
                </Badge>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/50 px-3.5 py-2.5">
                <span className="inline-flex items-center gap-2 font-medium text-foreground">
                  <CheckCircle2 className="size-3.5 text-success" />
                  Neon Postgres
                </span>
                <Badge variant="success" className="text-[10px]">
                  Connected
                </Badge>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/50 px-3.5 py-2.5">
                <span className="inline-flex items-center gap-2 font-medium text-foreground">
                  <ShieldCheck className="size-3.5 text-primary" />
                  Polar Billing
                </span>
                <Badge
                  variant={integrations.polarConfigured ? "success" : "outline"}
                  className="text-[10px]"
                >
                  {integrations.polarConfigured ? "Connected" : "Not configured"}
                </Badge>
              </div>

              <p className="pt-1 text-[11px] leading-relaxed text-muted-foreground">
                Thumbnails and trailers upload publicly to{" "}
                <code className="font-mono text-foreground">/public/*</code>.
                Lesson videos and attachments upload privately to{" "}
                <code className="font-mono text-foreground">/private/*</code>{" "}
                and stream with short-lived signed URLs.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <AdminShell>
      <React.Suspense
        fallback={
          <div className="flex items-center justify-center py-24">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        }
      >
        <AdminOverviewContent />
      </React.Suspense>
    </AdminShell>
  );
}
