"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { BrandMark } from "@/components/ui/brand-mark";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

function ResetPasswordInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = React.useState("");
  const [done, setDone] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError("Missing or expired reset token. Request a new reset link.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const { error: resetError } = await authClient.resetPassword({
        newPassword: password,
        token,
      });
      if (resetError) {
        setError(resetError.message || "Could not reset password.");
        setSubmitting(false);
        return;
      }
      setDone(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Network error. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <CardTitle className="text-xl">Choose a new password</CardTitle>
        <CardDescription>
          Enter a new password for your Meridian account.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {done ? (
          <div className="flex flex-col items-center py-4 text-center">
            <CheckCircle2 className="size-10 text-success" strokeWidth={1.75} />
            <p className="mt-3 text-sm font-medium text-foreground">
              Password updated
            </p>
            <Link
              href="/sign-in"
              className={cn(
                buttonVariants({ variant: "luminous", size: "default" }),
                "mt-5 w-full"
              )}
            >
              Sign in with new password
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-destructive/35 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
              >
                {error}
              </div>
            )}
            <div className="space-y-1.5">
              <label
                htmlFor="new-password"
                className="text-xs font-medium text-foreground"
              >
                New password
              </label>
              <input
                id="new-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 characters"
                className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring/40"
              />
            </div>
            <Button
              type="submit"
              variant="luminous"
              size="lg"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update password"
              )}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-5 py-12">
      <Link href="/" className="mb-8">
        <BrandMark />
      </Link>
      <React.Suspense
        fallback={
          <Card className="w-full max-w-md">
            <CardContent className="flex items-center justify-center py-12">
              <Loader2 className="size-6 animate-spin text-primary" />
            </CardContent>
          </Card>
        }
      >
        <ResetPasswordInner />
      </React.Suspense>
    </div>
  );
}
