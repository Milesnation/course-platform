import * as React from "react";
import type { Metadata } from "next";
import { Loader2 } from "lucide-react";
import { Footer } from "@/components/marketing/footer";
import { AppNavbar } from "@/components/platform/app-navbar";
import { DashboardClient } from "@/components/platform/dashboard-client";
import { getAuthenticatedProfile } from "@/lib/auth/server";
import { getDashboardCoursesForUser } from "@/lib/catalog-server";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

async function DashboardServerContent() {
  const profile = await getAuthenticatedProfile();
  const courses = await getDashboardCoursesForUser(profile?.id);
  return <DashboardClient courses={courses} />;
}

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <AppNavbar />
      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <React.Suspense
            fallback={
              <div className="flex items-center justify-center py-24">
                <Loader2 className="size-6 animate-spin text-primary" />
              </div>
            }
          >
            <DashboardServerContent />
          </React.Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
