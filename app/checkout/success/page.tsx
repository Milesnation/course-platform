"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Clock, Loader2, RefreshCw } from "lucide-react";
import { useDemoSession } from "@/components/demo-session-provider";
import { BrandMark } from "@/components/ui/brand-mark";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getPublicCourseBySlug } from "@/lib/catalog-public";
import { cn } from "@/lib/utils";

type ConfirmationState =
  | "checking"
  | "verified"
  | "unauthenticated"
  | "unavailable"
  | "pending"
  | "error";

interface EntitlementStatusResponse {
  verified?: boolean;
  billingConfigured?: boolean;
  error?: string;
}

const MAX_POLL_ATTEMPTS = 10;
const POLL_INTERVAL_MS = 1500;

function CheckoutConfirmationInner() {
  const searchParams = useSearchParams();
  const rawPlan = searchParams.get("plan") ?? "monthly";
  const plan =
    rawPlan === "lifetime" || rawPlan === "monthly" || rawPlan === "course"
      ? rawPlan
      : "monthly";
  const courseSlug = searchParams.get("course");

  const missingCourseSlug = plan === "course" && !courseSlug;

  const { refreshSession } = useDemoSession();
  const [status, setStatus] = React.useState<ConfirmationState>(
    missingCourseSlug ? "error" : "checking"
  );
  const [errorMessage, setErrorMessage] = React.useState<string | null>(
    missingCourseSlug
      ? "Missing course identifier for single-course checkout."
      : null
  );
  const [checkTrigger, setCheckTrigger] = React.useState(0);

  const handleRetryCheck = React.useCallback(() => {
    if (missingCourseSlug) return;
    setStatus("checking");
    setErrorMessage(null);
    setCheckTrigger((n) => n + 1);
  }, [missingCourseSlug]);

  React.useEffect(() => {
    if (missingCourseSlug) return;

    let active = true;
    let timerId: number | undefined;

    const params = new URLSearchParams({ plan });
    if (courseSlug) params.set("course", courseSlug);

    const poll = async (attempt: number) => {
      try {
        const res = await fetch(
          `/api/entitlements/status?${params.toString()}`,
          { cache: "no-store" }
        );
        if (!active) return;

        if (res.status === 401) {
          setStatus("unauthenticated");
          return;
        }

        const data = (await res.json().catch(() => ({}))) as EntitlementStatusResponse;
        if (!active) return;

        if (!res.ok) {
          setStatus("error");
          setErrorMessage(
            data.error || "Could not verify your purchase status."
          );
          return;
        }

        if (data.verified === true) {
          await refreshSession();
          if (active) {
            setStatus("verified");
          }
          return;
        }

        if (data.billingConfigured === false) {
          setStatus("unavailable");
          return;
        }

        if (attempt + 1 >= MAX_POLL_ATTEMPTS) {
          setStatus("pending");
          return;
        }

        timerId = window.setTimeout(() => {
          void poll(attempt + 1);
        }, POLL_INTERVAL_MS);
      } catch {
        if (!active) return;
        setStatus("error");
        setErrorMessage(
          "Network error while checking payment confirmation. Please retry."
        );
      }
    };

    void poll(0);

    return () => {
      active = false;
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
    };
  }, [plan, courseSlug, missingCourseSlug, checkTrigger, refreshSession]);

  const targetCourse = courseSlug
    ? getPublicCourseBySlug(courseSlug)
    : undefined;
  const firstLessonSlug = targetCourse?.sections[0]?.lessons[0]?.slug;
  const currentReturnUrl = `/checkout/success?${new URLSearchParams(
    courseSlug ? { plan, course: courseSlug } : { plan }
  ).toString()}`;

  return (
    <Card className="w-full max-w-md panel-featured">
      <CardContent className="flex flex-col items-center px-6 py-10 text-center">
        {status === "checking" && (
          <>
            <Loader2 className="size-10 animate-spin text-primary" />
            <h1 className="mt-5 text-xl font-semibold text-foreground">
              Confirming your purchase...
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Waiting for verified payment confirmation to unlock your access.
            </p>
          </>
        )}

        {status === "verified" && (
          <>
            <CheckCircle2
              className="size-11 text-success"
              strokeWidth={1.75}
            />
            <h1 className="mt-5 text-xl font-semibold text-foreground">
              Access unlocked
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {plan === "lifetime"
                ? "Lifetime All-Access is verified and active. Any prior monthly subscription has been cancelled."
                : plan === "monthly"
                  ? "Monthly All-Access is verified and active across the entire catalog."
                  : `Your purchase of ${targetCourse?.title ?? "this course"} is verified and unlocked.`}
            </p>

            <div className="mt-7 flex w-full flex-col gap-2.5">
              {targetCourse && firstLessonSlug ? (
                <Link
                  href={`/courses/${targetCourse.slug}/lessons/${firstLessonSlug}`}
                  className={cn(
                    buttonVariants({ variant: "luminous", size: "lg" }),
                    "w-full"
                  )}
                >
                  Start watching {targetCourse.title}
                </Link>
              ) : null}
              <Link
                href="/dashboard"
                className={cn(
                  buttonVariants({
                    variant: targetCourse ? "glass" : "luminous",
                    size: "lg",
                  }),
                  "w-full"
                )}
              >
                Go to Dashboard
              </Link>
            </div>
          </>
        )}

        {status === "unauthenticated" && (
          <>
            <AlertCircle className="size-10 text-warning" strokeWidth={1.75} />
            <h1 className="mt-5 text-xl font-semibold text-foreground">
              Sign in to verify your purchase
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Sign in to the account used for checkout so we can verify your
              entitlement on the server.
            </p>
            <div className="mt-7 flex w-full flex-col gap-2.5">
              <Link
                href={`/sign-in?redirectTo=${encodeURIComponent(currentReturnUrl)}`}
                className={cn(
                  buttonVariants({ variant: "luminous", size: "lg" }),
                  "w-full"
                )}
              >
                Sign in
              </Link>
            </div>
          </>
        )}

        {status === "unavailable" && (
          <>
            <Clock className="size-10 text-muted-foreground" strokeWidth={1.75} />
            <h1 className="mt-5 text-xl font-semibold text-foreground">
              Payment verification not connected
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Paid checkout webhooks are not configured in this environment, so
              paid access cannot be unlocked from this page.
            </p>
            <div className="mt-7 flex w-full flex-col gap-2.5">
              <Link
                href="/courses"
                className={cn(
                  buttonVariants({ variant: "luminous", size: "lg" }),
                  "w-full"
                )}
              >
                Browse Courses
              </Link>
              <Link
                href="/dashboard"
                className={cn(
                  buttonVariants({ variant: "glass", size: "lg" }),
                  "w-full"
                )}
              >
                Go to Dashboard
              </Link>
            </div>
          </>
        )}

        {status === "pending" && (
          <>
            <Clock className="size-10 text-primary" strokeWidth={1.75} />
            <h1 className="mt-5 text-xl font-semibold text-foreground">
              Waiting for payment confirmation
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              We haven&apos;t received verified payment confirmation for this
              plan yet. Access unlocks automatically once our billing webhook
              completes.
            </p>
            <div className="mt-7 flex w-full flex-col gap-2.5">
              <Button
                type="button"
                variant="luminous"
                size="lg"
                className="w-full"
                onClick={handleRetryCheck}
              >
                <RefreshCw className="size-4" />
                Check again
              </Button>
              <Link
                href="/dashboard"
                className={cn(
                  buttonVariants({ variant: "glass", size: "lg" }),
                  "w-full"
                )}
              >
                Go to Dashboard
              </Link>
            </div>
          </>
        )}

        {status === "error" && (
          <>
            <AlertCircle
              className="size-10 text-destructive"
              strokeWidth={1.75}
            />
            <h1 className="mt-5 text-xl font-semibold text-foreground">
              Could not verify purchase
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {errorMessage || "Unable to confirm your payment status."}
            </p>
            <div className="mt-7 flex w-full flex-col gap-2.5">
              <Button
                type="button"
                variant="luminous"
                size="lg"
                className="w-full"
                onClick={handleRetryCheck}
              >
                <RefreshCw className="size-4" />
                Try again
              </Button>
              <Link
                href="/courses"
                className={cn(
                  buttonVariants({ variant: "glass", size: "lg" }),
                  "w-full"
                )}
              >
                Back to Courses
              </Link>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-5 py-12">
      <Link href="/" className="mb-8">
        <BrandMark />
      </Link>
      <React.Suspense
        fallback={
          <Card className="w-full max-w-md">
            <CardContent className="flex flex-col items-center py-12">
              <Loader2 className="size-8 animate-spin text-primary" />
            </CardContent>
          </Card>
        }
      >
        <CheckoutConfirmationInner />
      </React.Suspense>
    </div>
  );
}
