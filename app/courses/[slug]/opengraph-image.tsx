import { ImageResponse } from "next/og";
import { formatUsd, siteConfig } from "@/config/site";
import { getAllLessonsForCourse } from "@/lib/catalog-public";
import { getCachedPublishedCourseBySlug } from "@/lib/catalog-server";

export const alt = "Course preview";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function CourseOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await getCachedPublishedCourseBySlug(slug);

  const title = course?.title ?? siteConfig.name;
  const subtitle = course?.subtitle ?? siteConfig.tagline;
  const lessonsCount = course ? getAllLessonsForCourse(course).length : 0;
  const priceLabel = course ? formatUsd(course.priceCents) : "$25";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background:
            "radial-gradient(circle at 80% 15%, #1d356b 0%, #070b1a 55%, #040712 100%)",
          color: "#f8fafc",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: "22px",
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: "#93b4ff",
            }}
          >
            {siteConfig.name}
          </div>
          {course && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "16px",
                fontSize: "20px",
                color: "#cbd5e1",
                border: "1px solid rgba(148, 163, 184, 0.25)",
                borderRadius: "999px",
                padding: "8px 20px",
                background: "rgba(15, 23, 42, 0.65)",
              }}
            >
              <span>{course.level}</span>
              <span>·</span>
              <span>{lessonsCount} lessons</span>
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              color: "#ffffff",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "28px",
              lineHeight: 1.38,
              color: "#94a3b8",
              maxWidth: "960px",
            }}
          >
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(148, 163, 184, 0.2)",
            paddingTop: "28px",
            fontSize: "22px",
            color: "#cbd5e1",
          }}
        >
          <span>By {siteConfig.instructor.name} · Free preview lessons</span>
          <span
            style={{
              color: "#93b4ff",
              fontWeight: 700,
              fontSize: "28px",
            }}
          >
            {priceLabel}
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
