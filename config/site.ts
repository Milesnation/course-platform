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
  tagline: "Practical engineering courses built from production systems.",
  description:
    "Self-paced video courses, production source code, and concise written guides.",
  navLinks: [
    { label: "Courses", href: "#courses" },
    { label: "Experience", href: "#experience" },
    { label: "Reviews", href: "#reviews" },
    { label: "Pricing", href: "#pricing" },
    { label: "FAQ", href: "#faq" },
  ],
  hero: {
    headlineStart: "Master Modern Craft",
    headlineAccent: "Ship Systems Faster",
    subtitle:
      "Self-paced engineering courses with downloadable source code, clear written guides, and adaptive HD streaming.",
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
      role: "Staff Full-Stack Engineer",
      company: "Linearity Labs",
      avatar: "/images/avatars/avatar-marcus.jpg",
      courseTag: "Production Next.js & Postgres",
      quote:
        "The webhook idempotency module saved our billing migration two weeks of edge-case bugs. Every lesson goes straight into real production trade-offs.",
    },
    {
      id: "elena-rostova",
      name: "Elena Rostova",
      role: "Senior Design Engineer",
      company: "Kiteframe",
      avatar: "/images/avatars/avatar-elena.jpg",
      courseTag: "Design Systems in Code",
      quote:
        "Finally a design systems course written by someone who maintains real Tailwind v4 tokens. We rebuilt our entire dark and light palette over a single weekend.",
    },
    {
      id: "devon-brooks",
      name: "Devon Brooks",
      role: "Founding Engineer",
      company: "RelayHQ",
      avatar: "/images/avatars/avatar-devon.jpg",
      courseTag: "Lifetime Member",
      quote:
        "Bought one course on Friday night, watched half before midnight, and upgraded to Lifetime on Saturday. Having Markdown notes and source zips right under the player is huge.",
    },
    {
      id: "priya-nair",
      name: "Priya Nair",
      role: "Principal Frontend Architect",
      company: "Northbeam Cloud",
      avatar: "/images/avatars/avatar-priya.jpg",
      courseTag: "Production Next.js & Postgres",
      quote:
        "The Next.js 16 caching and Suspense mental model clicked immediately. It walks through real auth and dynamic data boundaries instead of skipping the hard parts.",
    },
    {
      id: "tomasz-kowalski",
      name: "Tomasz Kowalski",
      role: "Indie SaaS Founder",
      company: "MetricPulse",
      avatar: "/images/avatars/avatar-tomasz.jpg",
      courseTag: "Applied AI Engineering",
      quote:
        "Stopped guessing on prompt changes and wired up a proper eval harness after lesson four. Tight 12-minute lessons you can actually finish before standup.",
    },
  ] satisfies DeveloperTestimonial[],
  instructor: {
    name: "Dev Miles",
    initials: "DM",
    role: "Founder & Instructor",
    avatar: "/images/avatars/miles.jpg" as string | null,
    headline: "Taught directly from systems I ship in production",
    bio: "Every course on Meridian is architected, coded, and recorded directly by me. Lessons stay tight and focused on real TypeScript, Postgres, and UI decisions you can reuse immediately.",
    highlights: [
      "Focused 8–15 minute lessons",
      "Downloadable source code & notes",
      "Updated as frameworks evolve",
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
        "Source code, slides & written notes",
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
        "All source repos, slides & Markdown guides",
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
      question: "Are source code files and written notes included?",
      answer:
        "Yes. Lessons include Markdown guides, downloadable source archives, and slides directly below the video player.",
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
