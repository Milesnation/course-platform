import * as React from "react";
import type { Metadata } from "next";
import { Loader2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Admin Studio",
  robots: { index: false, follow: false },
};

async function AdminGuard({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      }
    >
      <AdminGuard>{children}</AdminGuard>
    </React.Suspense>
  );
}
