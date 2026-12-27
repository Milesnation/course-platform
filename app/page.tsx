import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ClosingCta } from "@/components/marketing/closing-cta";
import { CourseCatalog } from "@/components/marketing/course-catalog";
import { FaqSection } from "@/components/marketing/faq-section";
import { Footer } from "@/components/marketing/footer";
import { HeroGlobeBackground } from "@/components/marketing/hero-globe-background";
import { HeroPlayerPreview } from "@/components/marketing/hero-player-preview";
import { InstructorSection } from "@/components/marketing/instructor-section";
import { Navbar } from "@/components/marketing/navbar";
import { PlatformExperience } from "@/components/marketing/platform-experience";
import { PricingSection } from "@/components/marketing/pricing-section";
import { TestimonialsSection } from "@/components/marketing/testimonials-section";
import { siteConfig } from "@/config/site";
import { getAllLessonsForCourse } from "@/lib/catalog-public";
import { getCachedPublishedCourses } from "@/lib/catalog-server";
import { cn } from "@/lib/utils";

async function resolveFreePreviewHref(): Promise<string> {
  const publishedCourses = await getCachedPublishedCourses();

  for (const course of publishedCourses) {
    const previewLesson = getAllLessonsForCourse(course).find(
      (lesson) => lesson.isFreePreview
    );
    if (previewLesson) {
      return `/courses/${course.slug}/lessons/${previewLesson.slug}`;
    }
  }

  if (publishedCourses[0]) {
    return `/courses/${publishedCourses[0].slug}`;
  }

  return "#courses";
}

export default async function HomePage() {
  const freePreviewHref = await resolveFreePreviewHref();
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-background text-foreground">
      <Navbar />

      <main className="flex-1">
        {/* 1. Hero — Cinematic Rotating Globe + Interactive Course Player */}
        <section className="dark relative isolate border-b border-border bg-background pt-24 pb-16 text-foreground sm:pt-36 sm:pb-24 lg:pt-44">
          <HeroGlobeBackground />

          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
              <h1 className="text-balance text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-foreground drop-shadow-[0_4px_24px_rgba(4,7,20,0.75)] sm:text-5xl lg:text-[3.75rem]">
                {siteConfig.hero.headlineStart}
                <br />
                <span className="text-horizon-emphasis">
                  {siteConfig.hero.headlineAccent}
                </span>
              </h1>

              <p className="mt-5 max-w-lg text-balance text-base leading-relaxed text-muted-foreground drop-shadow-[0_2px_14px_rgba(4,7,20,0.85)] sm:text-[1.05rem]">
                {siteConfig.hero.subtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <Link
                  href="/courses"
                  className={cn(
                    buttonVariants({ variant: "luminous", size: "lg" }),
                    "min-w-[164px]"
                  )}
                >
                  {siteConfig.hero.primaryCta}
                </Link>
                <Link
                  href={freePreviewHref}
                  className={cn(
                    buttonVariants({ variant: "glass", size: "lg" }),
                    "min-w-[164px]"
                  )}
                >
                  {siteConfig.hero.secondaryCta}
                </Link>
              </div>
            </div>

            <div id="preview-stage">
              <HeroPlayerPreview previewHref={freePreviewHref} />
            </div>
          </div>
        </section>

        <CourseCatalog />
        <PlatformExperience />
        <TestimonialsSection />
        <InstructorSection />
        <PricingSection />
        <FaqSection />
        <ClosingCta />
      </main>

      <Footer />
    </div>
  );
}
