"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useDemoSession } from "@/components/demo-session-provider";
import { Button, type ButtonProps } from "@/components/ui/button";

interface CheckoutButtonProps extends Omit<ButtonProps, "onClick" | "onError"> {
  plan: "course" | "monthly" | "lifetime";
  courseId?: string;
  courseSlug?: string;
  onError?: (message: string) => void;
}

/**
 * Initiates an authenticated Polar Checkout session via POST /api/polar/checkout.
 * - Logged-out visitors are routed to /sign-in?redirectTo=<currentPath> first.
 * - Authenticated users receive a Polar hosted checkout URL and redirect immediately.
 */
export function CheckoutButton({
  plan,
  courseId,
  courseSlug,
  onError,
  children,
  disabled,
  ...buttonProps
}: CheckoutButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useDemoSession();
  const [loading, setLoading] = React.useState(false);

  const handleCheckout = async () => {
    if (loading) return;

    if (!user) {
      const target = pathname || "/courses";
      router.push(`/sign-in?redirectTo=${encodeURIComponent(target)}`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/polar/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan,
          courseId,
          courseSlug,
          returnPath: pathname || "/courses",
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };

      if (res.status === 401) {
        const target = pathname || "/courses";
        router.push(`/sign-in?redirectTo=${encodeURIComponent(target)}`);
        return;
      }

      if (!res.ok || !data.url) {
        onError?.(
          data.error || "Could not start checkout right now. Please try again."
        );
        return;
      }

      window.location.assign(data.url);
    } catch {
      onError?.("Network error while starting checkout. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      disabled={disabled || loading}
      onClick={() => void handleCheckout()}
      {...buttonProps}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </Button>
  );
}
