import { Testimonials } from "@/components/ui/unique-testimonial";

export function TestimonialsSection() {
  return (
    <section id="reviews" className="relative py-16 sm:py-20">
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <h2 className="text-center text-2xl font-semibold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-3xl">
          From engineers using the platform
        </h2>

        <div className="mt-6">
          <Testimonials />
        </div>
      </div>
    </section>
  );
}
