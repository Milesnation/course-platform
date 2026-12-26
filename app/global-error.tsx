"use client";

import * as React from "react";
import * as Sentry from "@sentry/nextjs";

export default function GlobalError({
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
    <html lang="en" className="dark">
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#060916] px-6 text-center text-[#f1f5f9] antialiased">
        <div className="max-w-md space-y-4 rounded-2xl border border-white/10 bg-[#0c1226] p-8 shadow-2xl">
          <h1 className="text-xl font-semibold tracking-tight">
            Something went wrong
          </h1>
          <p className="text-sm text-[#94a3b8]">
            An unexpected error occurred and has been reported automatically.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-[#4f7dff] px-5 text-sm font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
