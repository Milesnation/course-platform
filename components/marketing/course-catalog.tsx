import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Clock, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { formatUsd } from "@/config/site";
import {
  getAllLessonsForCourse,
  getCourseDurationLabel,
} from "@/lib/catalog-public";
import { getCachedPublishedCourses } from "@/lib/catalog-server";
import { cn } from "@/lib/utils";

export async function CourseCatalog() {
  const publishedCourses = await getCachedPublishedCourses();
  const featured = publishedCourses.slice(0, 6);

  return (
    <section id="courses" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-3xl">
              Courses
            </h2>
            <p className="mt-2 text-base text-muted-foreground">
              Watch free preview lessons before you buy.
            </p>
          </div>
          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-opacity hover:opacity-80"
          >
            View all courses
            <ArrowUpRight className="size-4" strokeWidth={1.75} />
          </Link>
        </div>

        {featured.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-12 text-center">
            <p className="text-base font-medium text-foreground">
              New courses are in production
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Self-paced courses with free preview lessons and downloadable
              resources will appear here as soon as they launch.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-5 lg:grid-cols-3 lg:gap-6">
          {featured.map((course) => {
            const lessonsCount = getAllLessonsForCourse(course).length;
            const durationLabel = getCourseDurationLabel(course);
            return (
              <SpotlightCard
                key={course.slug}
                className="group transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex h-full flex-col">
                  {/* 16:9 Course Cover */}
                  <Link
                    href={`/courses/${course.slug}`}
                    className="relative block aspect-[16/9] w-full overflow-hidden border-b border-border bg-[#050918]"
                  >
                    <Image
                      src={course.thumbnail}
                      alt={course.title}
                      fill
                      sizes="(max-width: 768px) 50vw, (max-width: 1200px) 50vw, 360px"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#040714]/80 via-transparent to-transparent" />
                    <div className="absolute left-3.5 top-3.5 hidden sm:block">
                      <Badge
                        variant="luminous"
                        className="border-white/15 bg-[#070c1f]/75 text-[11px] text-white"
                      >
                        <Play className="size-3 fill-current text-[#84a9ff]" />
                        Free Preview
                      </Badge>
                    </div>
                    <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[10px] text-white/85 sm:bottom-3 sm:left-3.5 sm:right-3.5 sm:text-[11px]">
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums sm:gap-1.5">
                        <BookOpen
                          className="size-3 text-[#84a9ff] sm:size-3.5"
                          strokeWidth={1.75}
                        />
                        {lessonsCount} {lessonsCount === 1 ? "lesson" : "lessons"}
                      </span>
                      <span className="hidden items-center gap-1.5 font-mono tabular-nums sm:inline-flex">
                        <Clock
                          className="size-3.5 text-[#84a9ff]"
                          strokeWidth={1.75}
                        />
                        {durationLabel}
                      </span>
                    </div>
                  </Link>

                  <CardHeader className="flex-1 p-3 pb-2.5 sm:p-6 sm:pb-5">
                    <Link
                      href={`/courses/${course.slug}`}
                      className="transition-colors hover:text-primary"
                    >
                      <CardTitle className="line-clamp-2 text-[13px] leading-snug sm:text-base lg:text-[1.05rem]">
                        {course.title}
                      </CardTitle>
                    </Link>
                    <CardDescription className="mt-1 line-clamp-2 text-[11px] leading-relaxed sm:mt-1.5 sm:text-sm">
                      {course.subtitle}
                    </CardDescription>
                  </CardHeader>

                  <CardFooter className="flex items-center justify-between gap-1.5 border-t border-border px-3 py-2.5 sm:px-6 sm:py-4">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono text-sm font-semibold tabular-nums text-foreground sm:text-lg">
                        {formatUsd(course.priceCents)}
                      </span>
                      <span className="hidden text-xs text-muted-foreground sm:inline">
                        one-time
                      </span>
                    </div>
                    <Link
                      href={`/courses/${course.slug}`}
                      className={cn(
                        buttonVariants({ variant: "secondary", size: "sm" }),
                        "h-7 px-2.5 text-[11px] group-hover:border-border-strong sm:h-8 sm:px-3 sm:text-xs"
                      )}
                    >
                      Preview
                    </Link>
                  </CardFooter>
                </div>
              </SpotlightCard>
            );
          })}
          </div>
        )}
      </div>
    </section>
  );
}
