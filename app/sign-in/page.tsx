"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import {
  AuthCardFallback,
  AuthGlassPanel,
  AuthHorizonShell,
  GoogleMark,
  authGoogleButtonClassName,
  authInputClassName,
} from "@/components/auth/auth-horizon-shell";
import { useDemoSession } from "@/components/demo-session-provider";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

function getSafeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

function SignInFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshSession } = useDemoSession();

  const nextPath = getSafeNextPath(
    searchParams.get("redirectTo") ?? searchParams.get("next")
  );

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [googlePending, setGooglePending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const { error: signInError } = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInError) {
        setError(signInError.message || "Invalid email or password.");
        setSubmitting(false);
        return;
      }

      await refreshSession();
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Network error. Please try again."
      );
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setGooglePending(true);
    try {
      const { error: socialError } = await authClient.signIn.social({
        provider: "google",
        callbackURL: nextPath,
      });
      if (socialError) {
        setError(socialError.message || "Google sign-in failed.");
        setGooglePending(false);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not start Google sign-in."
      );
      setGooglePending(false);
    }
  };

  const busy = submitting || googlePending;

  return (
    <AuthGlassPanel>
      <div className="space-y-1.5">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground sm:text-[1.35rem]">
          Sign in to your account
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Continue watching your courses and track progress.
        </p>
      </div>

      <div className="mt-6 space-y-5">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/35 bg-destructive/10 px-3.5 py-3 text-xs font-medium leading-relaxed text-destructive"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              strokeWidth={1.75}
            />
            <span>{error}</span>
          </div>
        )}

        <Button
          type="button"
          variant="ghost"
          size="lg"
          className={authGoogleButtonClassName}
          disabled={busy}
          onClick={handleGoogle}
        >
          {googlePending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <GoogleMark />
          )}
          Continue with Google
        </Button>

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-[#94b2ff]/[0.08]" />
          <span className="text-[11px] font-medium tracking-wide text-muted-foreground/85">
            or continue with email
          </span>
          <div className="h-px flex-1 bg-[#94b2ff]/[0.08]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="block text-xs font-medium text-foreground/90"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              disabled={busy}
              className={authInputClassName}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="password"
                className="text-xs font-medium text-foreground/90"
              >
                Password
              </label>
              <Link
                href="/forgot-password"
                className="-my-1 inline-block rounded py-1 text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-[#070d20]"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                disabled={busy}
                className={cn(authInputClassName, "pr-11")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                disabled={busy}
                className="absolute right-0.5 top-1/2 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
              >
                {showPassword ? (
                  <EyeOff className="size-4" strokeWidth={1.75} />
                ) : (
                  <Eye className="size-4" strokeWidth={1.75} />
                )}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            variant="luminous"
            size="lg"
            className="group mt-2 h-11 w-full"
            disabled={busy}
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign in
                <ArrowRight
                  className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  strokeWidth={2}
                />
              </>
            )}
          </Button>
        </form>

        <p className="border-t border-[#94b2ff]/[0.07] pt-5 text-center text-xs text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link
            href="/sign-up"
            className="-my-1 inline-block rounded py-1 font-medium text-primary underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-[#070d20]"
          >
            Create one
          </Link>
        </p>
      </div>
    </AuthGlassPanel>
  );
}

export default function SignInPage() {
  return (
    <AuthHorizonShell
      headlineStart="Pick up right where"
      headlineAccent="you left off."
      subtitle="Resume your lessons at the exact timestamp you paused, with downloadable source code and written guides ready whenever you are."
      topActionHref="/sign-up"
      topActionLabel="Create account"
    >
      <React.Suspense fallback={<AuthCardFallback />}>
        <SignInFormInner />
      </React.Suspense>
    </AuthHorizonShell>
  );
}
