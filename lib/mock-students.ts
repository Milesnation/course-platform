import { PUBLIC_COURSES } from "@/lib/catalog-public";

export interface MockStudent {
  id: string;
  name: string;
  email: string;
  avatar: string;
  joinedAt: string;
  tier: "lifetime" | "monthly" | "single" | "free";
  subscriptionStatus?: "active" | "canceled_at_period_end";
  currentPeriodEnd?: string;
  ownedCourseSlugs: string[];
  polarCustomerId: string;
  completedLessonsCount: number;
}

export const MOCK_STUDENTS: MockStudent[] = [
  {
    id: "usr_01",
    name: "Marcus Chen",
    email: "marcus@linearitylabs.dev",
    avatar: "/images/avatars/avatar-marcus.jpg",
    joinedAt: "Oct 12, 2026",
    tier: "lifetime",
    ownedCourseSlugs: PUBLIC_COURSES.map((c) => c.slug),
    polarCustomerId: "cus_polar_9f2a1c",
    completedLessonsCount: 16,
  },
  {
    id: "usr_02",
    name: "Elena Rostova",
    email: "elena@kiteframe.io",
    avatar: "/images/avatars/avatar-elena.jpg",
    joinedAt: "Nov 03, 2026",
    tier: "monthly",
    subscriptionStatus: "active",
    currentPeriodEnd: "Jan 03, 2027",
    ownedCourseSlugs: PUBLIC_COURSES.map((c) => c.slug),
    polarCustomerId: "cus_polar_4b8e2d",
    completedLessonsCount: 11,
  },
  {
    id: "usr_03",
    name: "Devon Brooks",
    email: "devon@relayhq.com",
    avatar: "/images/avatars/avatar-devon.jpg",
    joinedAt: "Nov 18, 2026",
    tier: "lifetime",
    ownedCourseSlugs: PUBLIC_COURSES.map((c) => c.slug),
    polarCustomerId: "cus_polar_7c1d9a",
    completedLessonsCount: 14,
  },
  {
    id: "usr_04",
    name: "Priya Nair",
    email: "priya@northbeam.cloud",
    avatar: "/images/avatars/avatar-priya.jpg",
    joinedAt: "Dec 01, 2026",
    tier: "single",
    ownedCourseSlugs: [
      "fullstack-nextjs-architecture",
      "typescript-type-level-mastery",
    ],
    polarCustomerId: "cus_polar_2e6f0b",
    completedLessonsCount: 7,
  },
  {
    id: "usr_05",
    name: "Tomasz Kowalski",
    email: "tomasz@metricpulse.app",
    avatar: "/images/avatars/avatar-tomasz.jpg",
    joinedAt: "Dec 09, 2026",
    tier: "monthly",
    subscriptionStatus: "canceled_at_period_end",
    currentPeriodEnd: "Jan 09, 2027",
    ownedCourseSlugs: PUBLIC_COURSES.map((c) => c.slug),
    polarCustomerId: "cus_polar_8a4c5e",
    completedLessonsCount: 5,
  },
  {
    id: "usr_06",
    name: "Samira Haddad",
    email: "samira@haddad.dev",
    avatar: "/images/avatars/avatar-elena.jpg",
    joinedAt: "Dec 21, 2026",
    tier: "free",
    ownedCourseSlugs: [],
    polarCustomerId: "cus_polar_none",
    completedLessonsCount: 1,
  },
];
