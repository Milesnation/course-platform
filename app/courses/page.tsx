import * as React from "react";
import type { Metadata } from "next";
import { Footer } from "@/components/marketing/footer";
import { AppNavbar } from "@/components/platform/app-navbar";
import { CoursesCatalogClient } from "@/components/platform/courses-catalog-client";
import { getCachedPublishedCourses } from "@/lib/catalog-server";

export const metadata: Metadata = {
  title: "Courses",
  description:
    "Browse self-paced engineering courses with downloadable source code, Markdown guides, and free preview lessons.",
};

async function CoursesCatalogServer() {
  const courses = await getCachedPublishedCourses();
  return <CoursesCatalogClient courses={courses} />;
}

export default function CoursesIndexPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <AppNavbar />
      <React.Suspense
        fallback={
          <main className="flex-1 py-16">
            <div className="mx-auto max-w-6xl px-5 sm:px-8">
              <div className="h-9 w-40 animate-pulse rounded-lg bg-secondary" />
            </div>
          </main>
        }
      >
        <CoursesCatalogServer />
      </React.Suspense>
      <Footer />
    </div>
  );
}
