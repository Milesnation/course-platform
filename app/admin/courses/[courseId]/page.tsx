import * as React from "react";
import { Loader2 } from "lucide-react";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { CourseEditorClient } from "@/components/admin/course-editor-client";
import { getAdminCourseDetailById } from "@/lib/admin-courses";
import { requireAdmin } from "@/lib/auth/server";

async function AdminCourseDetailContent({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  await requireAdmin();
  const { courseId } = await params;
  const course = await getAdminCourseDetailById(courseId);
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
