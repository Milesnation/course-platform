"use client";

import * as React from "react";
import Link from "next/link";
import * as Sentry from "@sentry/nextjs";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center bg-background px-5 py-16 text-center">
      <div className="max-w-md rounded-2xl border border-border bg-card p-8 shadow-lg">
        <AlertCircle
          className="mx-auto size-10 text-destructive"
          strokeWidth={1.75}
        />
        <h1 className="mt-4 text-xl font-semibold text-foreground">
          Unable to load this page
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We hit an unexpected issue while rendering this view. Try reloading or
          return home.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button type="button" variant="luminous" onClick={() => reset()}>
            <RefreshCw className="size-4" />
            Try again
          </Button>
          <Link
            href="/"
            className={cn(buttonVariants({ variant: "glass", size: "default" }))}
          >
            Back home
          </Link>
        </div>
      </div>
    </div>
  );
}
