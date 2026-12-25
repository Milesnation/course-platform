import * as React from "react";
import { Loader2 } from "lucide-react";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { CourseEditorClient } from "@/components/admin/course-editor-client";
import { getAdminCourseById } from "@/lib/admin-courses";

async function AdminCourseDetailContent({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const course = await getAdminCourseById(courseId);
  if (!course) notFound();

  return <CourseEditorClient initialCourse={course} />;
}

export default function AdminCourseDetailPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  return (
    <AdminShell>
      <React.Suspense
        fallback={
          <div className="flex items-center justify-center py-24">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        }
      >
        <AdminCourseDetailContent params={params} />
      </React.Suspense>
    </AdminShell>
  );
}
