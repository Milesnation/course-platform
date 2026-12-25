"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import {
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

export default function SignUpPage() {
  const router = useRouter();
  const { refreshSession } = useDemoSession();

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [googlePending, setGooglePending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const { error: signUpError } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      if (signUpError) {
        setError(
          signUpError.message || "Could not create your account. Try again."
        );
        setSubmitting(false);
        return;
      }

      await refreshSession();
      router.push("/dashboard");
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
        callbackURL: "/dashboard",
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
    <AuthHorizonShell
      headlineStart="Start building with"
      headlineAccent="production craft."
      subtitle="Create your Meridian account to save lesson progress, access downloadable source code, and unlock courses anytime."
      topActionHref="/sign-in"
      topActionLabel="Sign in"
    >
      <AuthGlassPanel>
        <div className="space-y-1.5">
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground sm:text-[1.35rem]">
            Create your account
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Save your lesson progress and unlock courses anytime.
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
                htmlFor="name"
                className="block text-xs font-medium text-foreground/90"
              >
                Full name
              </label>
              <input
                id="name"
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Dev Miles"
                disabled={busy}
                className={authInputClassName}
              />
            </div>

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
              <label
                htmlFor="password"
                className="block text-xs font-medium text-foreground/90"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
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
                  Creating account...
                </>
              ) : (
                <>
                  Create account
                  <ArrowRight
                    className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    strokeWidth={2}
                  />
                </>
              )}
            </Button>
          </form>

          <p className="border-t border-[#94b2ff]/[0.07] pt-5 text-center text-xs text-muted-foreground">
            Already have an account?{" "}
            <Link
              href="/sign-in"
              className="-my-1 inline-block rounded py-1 font-medium text-primary underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-[#070d20]"
            >
              Sign in
            </Link>
          </p>
        </div>
      </AuthGlassPanel>
    </AuthHorizonShell>
  );
}
