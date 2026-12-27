export interface DemoCourse {
  slug: string;
  title: string;
  subtitle: string;
  thumbnail: string;
  priceCents: number;
  lessonsCount: number;
  durationLabel: string;
}

export interface PricingTier {
  id: "single" | "monthly" | "lifetime";
  name: string;
  priceLabel: string;
  cadence: string;
  ctaLabel: string;
  featured?: boolean;
  badge?: string;
  features: string[];
}

export interface DeveloperTestimonial {
  id: string;
  name: string;
  role: string;
  company: string;
  avatar: string;
  courseTag: string;
  quote: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const siteConfig = {
  name: "MERIDIAN",
  tagline: "Focused online courses built for real-world results.",
  description:
    "Self-paced video courses, downloadable resources, and concise written guides.",
  navLinks: [
    { label: "Courses", href: "#courses" },
    { label: "Experience", href: "#experience" },
    { label: "Reviews", href: "#reviews" },
    { label: "Pricing", href: "#pricing" },
    { label: "FAQ", href: "#faq" },
  ],
  hero: {
    headlineStart: "Master Modern Skills",
    headlineAccent: "Learn Without Fluff",
    subtitle:
      "Self-paced video courses with downloadable resources, clear written guides, and adaptive HD streaming.",
    primaryCta: "Explore Courses",
    secondaryCta: "Watch Free Preview",
  },
  demoCourses: [
    {
      slug: "fullstack-nextjs-architecture",
      title: "Production Next.js & Postgres",
      subtitle:
        "App Router caching, Drizzle migrations, and webhook-driven billing.",
      thumbnail: "/images/course-fullstack.jpg",
      priceCents: 2500,
      lessonsCount: 28,
      durationLabel: "5h 40m",
    },
    {
      slug: "scalable-ui-design-systems",
      title: "Design Systems in Code",
      subtitle:
        "Token-driven Tailwind v4 and Shadcn libraries with dark and light parity.",
      thumbnail: "/images/course-design-systems.jpg",
      priceCents: 2500,
      lessonsCount: 22,
      durationLabel: "4h 15m",
    },
    {
      slug: "practical-ai-engineering",
      title: "Applied AI Engineering",
      subtitle:
        "Streaming workflows, structured outputs, retrieval, and evaluation loops.",
      thumbnail: "/images/course-ai-systems.jpg",
      priceCents: 2500,
      lessonsCount: 24,
      durationLabel: "4h 50m",
    },
  ] satisfies DemoCourse[],
  testimonials: [
    {
      id: "marcus-chen",
      name: "Marcus Chen",
      role: "Growth Strategist",
      company: "Linearity Labs",
      avatar: "/images/avatars/avatar-marcus.jpg",
      courseTag: "Marketing 2.0",
      quote:
        "Every module cuts straight to practical frameworks you can apply the same week. Zero filler, crisp pacing, and notes I keep coming back to.",
    },
    {
      id: "elena-rostova",
      name: "Elena Rostova",
      role: "Creative Director",
      company: "Kiteframe",
      avatar: "/images/avatars/avatar-elena.jpg",
      courseTag: "The New Rules Of Content",
      quote:
        "Finally a course platform designed for focus. I rebuilt our entire content workflow over a single weekend using the lessons and templates.",
    },
    {
      id: "devon-brooks",
      name: "Devon Brooks",
      role: "Founder",
      company: "RelayHQ",
      avatar: "/images/avatars/avatar-devon.jpg",
      courseTag: "Lifetime Member",
      quote:
        "Bought one course on Friday night, watched half before midnight, and upgraded to Lifetime on Saturday. Having structured guides and downloads right under the player is huge.",
    },
    {
      id: "priya-nair",
      name: "Priya Nair",
      role: "Product Lead",
      company: "Northbeam",
      avatar: "/images/avatars/avatar-priya.jpg",
      courseTag: "AI Workflows for Creators",
      quote:
        "Tight, actionable lessons that respect your time. I love being able to resume on another device at the exact second I paused.",
    },
    {
      id: "tomasz-kowalski",
      name: "Tomasz Kowalski",
      role: "Indie Founder",
      company: "MetricPulse",
      avatar: "/images/avatars/avatar-tomasz.jpg",
      courseTag: "Zero-Budget Launch Strategy",
      quote:
        "Clear explanations, real examples, and bite-sized 10-minute lessons you can actually finish before your workday starts.",
    },
  ] satisfies DeveloperTestimonial[],
  instructor: {
    name: "Dev Miles",
    initials: "DM",
    role: "Founder & Instructor",
    avatar: "/images/avatars/miles.jpg" as string | null,
    headline: "Practical lessons built from real-world experience",
    bio: "Every course on Meridian is crafted and recorded with clarity in mind. Lessons stay tight, structured, and focused on real skills, playbooks, and frameworks you can apply immediately.",
    highlights: [
      "Focused 8–15 minute lessons",
      "Downloadable resources & notes",
      "Updated as tools & practices evolve",
    ],
  },
  pricingTiers: [
    {
      id: "single",
      name: "Single Course",
      priceLabel: "$25",
      cadence: "one-time",
      ctaLabel: "Choose a Course",
      features: [
        "Lifetime access to one course",
        "Free preview lessons before buying",
        "Adaptive 1080p streaming with resume",
        "Templates, slides & written notes",
      ],
    },
    {
      id: "monthly",
      name: "Monthly All-Access",
      priceLabel: "$50",
      cadence: "per month",
      ctaLabel: "Start Monthly",
      features: [
        "Full access to every course",
        "New releases included as they launch",
        "Cancel anytime; keep access through period end",
        "Self-serve receipts & billing portal",
      ],
    },
    {
      id: "lifetime",
      name: "Lifetime All-Access",
      priceLabel: "$250",
      cadence: "one-time",
      ctaLabel: "Get Lifetime Access",
      featured: true,
      badge: "Best Value",
      features: [
        "Every current and future course forever",
        "Auto-cancels any active monthly plan",
        "All templates, slides & written guides",
        "All future course updates included",
      ],
    },
  ] satisfies PricingTier[],
  faqs: [
    {
      id: "free-preview",
      question: "Can I watch lessons before paying?",
      answer:
        "Yes. Every course includes free preview lessons you can watch right away with no account required.",
    },
    {
      id: "upgrade-lifetime",
      question: "What happens if I upgrade from Monthly to Lifetime?",
      answer:
        "Your active monthly subscription is cancelled automatically as soon as your Lifetime purchase completes, so you are never billed twice.",
    },
    {
      id: "cancel-monthly",
      question: "Do I keep access after cancelling a monthly plan?",
      answer:
        "Yes. Cancelling stops future renewals while keeping full catalog access until the end of your current paid period.",
    },
    {
      id: "source-code",
      question: "Are downloadable resources and written notes included?",
      answer:
        "Yes. Lessons include structured written guides, downloadable files, templates, and slides directly below the video player.",
    },
    {
      id: "future-courses",
      question: "Does Lifetime include future courses?",
      answer:
        "Yes. Lifetime all-access covers every existing course plus every new course and update published in the future.",
    },
    {
      id: "refunds-invoices",
      question: "How do receipts and company invoices work?",
      answer:
        "Receipts are emailed automatically after checkout, and invoices or subscription settings can be managed anytime from your account.",
    },
  ] satisfies FaqItem[],
} as const;

export function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}
