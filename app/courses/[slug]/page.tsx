import { notFound } from "next/navigation";
import { Footer } from "@/components/marketing/footer";
import { AppNavbar } from "@/components/platform/app-navbar";
import { CourseSalesClient } from "@/components/platform/course-sales-client";
import { getPublicCourseBySlug, PUBLIC_COURSES } from "@/lib/catalog-public";

export function generateStaticParams() {
  return PUBLIC_COURSES.map((course) => ({ slug: course.slug }));
}

export default async function CourseSalesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = getPublicCourseBySlug(slug);
  if (!course) notFound();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <AppNavbar />
      <main className="flex-1">
        <CourseSalesClient course={course} />
      </main>
      <Footer />
    </div>
  );
}
