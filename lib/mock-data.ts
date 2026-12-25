export type CourseStatus = "published" | "draft" | "archived";
export type VideoStatus = "ready" | "processing" | "none";
export type ResourceType = "file" | "link";
export type DemoAccessMode =
  | "visitor"
  | "single"
  | "monthly"
  | "lifetime"
  | "admin";

export interface MockResource {
  id: string;
  type: ResourceType;
  title: string;
  meta: string; // e.g., "4.2 MB · ZIP" or "github.com"
  url: string;
}

export interface MockLesson {
  id: string;
  slug: string;
  title: string;
  summary: string;
  duration: string;
  durationSeconds: number;
  youtubeId: string;
  isFreePreview: boolean;
  videoStatus: VideoStatus;
  whatYouLearn: string[];
  markdownNotes: string;
  codeSnippet?: {
    filename: string;
    code: string;
  };
  resources: MockResource[];
}

export interface MockSection {
  id: string;
  title: string;
  lessons: MockLesson[];
}

export type TopicId =
  | "web-dev"
  | "ui-design"
  | "typescript"
  | "ai-engineering"
  | "backend"
  | "testing"
  | "product-mgmt"
  | "mobile-dev"
  | "cloud-devops"
  | "data-analytics"
  | "security"
  | "leadership";

export const LEARNING_TOPICS: { id: TopicId; label: string }[] = [
  { id: "web-dev", label: "Web Development" },
  { id: "product-mgmt", label: "Product Management" },
  { id: "ui-design", label: "UI & Design" },
  { id: "ai-engineering", label: "AI & Machine Learning" },
  { id: "backend", label: "Backend & Systems" },
  { id: "cloud-devops", label: "Cloud & DevOps" },
  { id: "mobile-dev", label: "Mobile Development" },
  { id: "data-analytics", label: "Data & Analytics" },
  { id: "security", label: "Security & Testing" },
  { id: "leadership", label: "Tech Leadership" },
];

export interface MockCourse {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  thumbnail: string;
  trailerYoutubeId: string;
  priceCents: number;
  polarProductId: string;
  status: CourseStatus;
  level: "Beginner" | "Intermediate" | "Advanced" | "All Levels";
  category: string;
  topics: TopicId[];
  updatedAt: string;
  ordersCount: number;
  sections: MockSection[];
}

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

// Verified, embeddable real developer/engineering YouTube video IDs
const YT = {
  nextjs: "Sklc_fQBmcs",
  react: "Tn6-PIqc4UM",
  postgres: "qw--VYLpxG4",
  typescript: "zQnBQ4tB3ZA",
  tailwind: "mr15Xzb1Ook",
  drizzle: "7-NZ0byposM",
  auth: "2-6qqwmSLjg",
  websockets: "1BfCnjr_Vjg",
  docker: "Gjnup-PuquQ",
  testing: "u6gSSpfsoOQ",
  ai: "aircAruvnKk",
  caching: "VBlSe8tvg4U",
  product: "yUOC-Y0f5ZQ",
  systemDesign: "F2FmIPmTY_0",
  kubernetes: "PziYflu8cB8",
  python: "x7X9w_GIm1s",
  mobile: "0-S5a0eXPoc",
  security: "inWWhr5tnEA",
  figma: "HZuk6Wkx_Eg",
  sql: "HXV3zeQKqGY",
} as const;

export const MOCK_COURSES: MockCourse[] = [
  {
    id: "crs_01",
    slug: "fullstack-nextjs-architecture",
    title: "Production Next.js & Postgres",
    subtitle:
      "App Router caching, Drizzle migrations, and webhook-driven billing.",
    description:
      "Architect a production full-stack application from schema design to idempotent payment webhooks, streaming React Server Components, and zero-downtime Postgres migrations on Neon.",
    thumbnail: "/images/course-fullstack.jpg",
    trailerYoutubeId: YT.nextjs,
    priceCents: 2500,
    polarProductId: "prod_polar_nextjs_01",
    status: "published",
    level: "Intermediate",
    category: "Web Development",
    topics: ["web-dev", "backend", "typescript"],
    updatedAt: "Dec 2026",
    ordersCount: 148,
    sections: [
      {
        id: "sec_nx_1",
        title: "Getting Started",
        lessons: [
          {
            id: "lsn_nx_1",
            slug: "course-architecture-overview",
            title: "Course architecture overview",
            summary:
              "Walk through the full production topology: Next.js App Router, Neon Postgres, Drizzle ORM, and server-side entitlements.",
            duration: "06:24",
            durationSeconds: 384,
            youtubeId: YT.nextjs,
            isFreePreview: true,
            videoStatus: "ready",
            whatYouLearn: [
              "Separate cached public pages from dynamic user-scoped shells",
              "Structure domain modules cleanly under lib/ and db/",
              "Plan database tables that remain migration-safe over time",
            ],
            markdownNotes:
              "Before writing a single route handler, establish clear boundaries between **public catalog reads** (cached with `use cache` + `cacheTag`) and **per-user dynamic reads** wrapped inside `<Suspense>`.",
            codeSnippet: {
              filename: "lib/catalog.ts",
              code: `import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";

export async function getPublishedCourses() {
  "use cache";
  cacheLife("hours");
  cacheTag("courses");
  return db.query.courses.findMany({
    where: (c, { eq }) => eq(c.status, "published"),
  });
}`,
            },
            resources: [
              {
                id: "res_nx_1",
                type: "file",
                title: "architecture-blueprint.pdf",
                meta: "1.8 MB · PDF",
                url: "#download-blueprint",
              },
              {
                id: "res_nx_2",
                type: "link",
                title: "Starter repository on GitHub",
                meta: "github.com",
                url: "https://github.com",
              },
            ],
          },
          {
            id: "lsn_nx_2",
            slug: "neon-drizzle-schema-design",
            title: "Neon Postgres & Drizzle schema design",
            summary:
              "Model courses, sections, lessons, and normalized entitlements with strict foreign keys and safe deletion constraints.",
            duration: "11:45",
            durationSeconds: 705,
            youtubeId: YT.drizzle,
            isFreePreview: true,
            videoStatus: "ready",
            whatYouLearn: [
              "Protect purchased courses with ON DELETE RESTRICT",
              "Use composite primary keys for lesson progress upserts",
              "Test migrations safely on isolated Neon preview branches",
            ],
            markdownNotes:
              "Keep billing and access state explicit. Using `ON DELETE RESTRICT` on `entitlements.courseId` guarantees an admin can never accidentally hard-delete a course students paid for.",
            codeSnippet: {
              filename: "db/schema.ts",
              code: `export const entitlements = pgTable("entitlements", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").references(() => userProfiles.id, { onDelete: "set null" }),
  courseId: uuid("course_id").references(() => courses.id, { onDelete: "restrict" }),
  type: entitlementTypeEnum("type").notNull(),
  status: entitlementStatusEnum("status").notNull(),
});`,
            },
            resources: [
              {
                id: "res_nx_3",
                type: "file",
                title: "drizzle-schema-starter.zip",
                meta: "340 KB · ZIP",
                url: "#download-schema",
              },
            ],
          },
          {
            id: "lsn_nx_3",
            slug: "cache-components-and-suspense",
            title: "Cache Components & Suspense boundaries",
            summary:
              "Master Next.js 16 Cache Components, tag-based revalidation with updateTag, and streaming dynamic shells.",
            duration: "12:18",
            durationSeconds: 738,
            youtubeId: YT.caching,
            isFreePreview: false,
            videoStatus: "ready",
            whatYouLearn: [
              "Avoid blocking-route errors with targeted Suspense boundaries",
              "Invalidate cached catalog reads immediately using updateTag",
              "Stream personalized buy buttons on top of static course pages",
            ],
            markdownNotes:
              "Static course details and curriculum trees belong in the cached shell, while ownership checks and resume buttons stream in independently via `<Suspense>`.",
            resources: [
              {
                id: "res_nx_4",
                type: "file",
                title: "caching-patterns.md",
                meta: "42 KB · MD",
                url: "#download-caching",
              },
            ],
          },
        ],
      },
      {
        id: "sec_nx_2",
        title: "Auth, Billing & Webhooks",
        lessons: [
          {
            id: "lsn_nx_4",
            slug: "setting-up-authentication",
            title: "Setting up server-first authentication",
            summary:
              "Configure session verification, optimistic route guards in proxy.ts, and database-backed admin role enforcement.",
            duration: "14:10",
            durationSeconds: 850,
            youtubeId: YT.auth,
            isFreePreview: false,
            videoStatus: "ready",
            whatYouLearn: [
              "Enforce requireUser() and requireAdmin() on every mutation",
              "Keep proxy.ts strictly for fast optimistic redirects",
              "Safely bootstrap the sole instructor role without public exposure",
            ],
            markdownNotes:
              "Treat `proxy.ts` purely as a fast UX redirect layer. Real authorization always runs close to the data inside Server Components, Server Actions, and Route Handlers.",
            codeSnippet: {
              filename: "lib/auth/guards.ts",
              code: `export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") {
    notFound();
  }
  return user;
}`,
            },
            resources: [
              {
                id: "res_nx_5",
                type: "file",
                title: "auth-guards.ts",
                meta: "18 KB · TS",
                url: "#download-guards",
              },
            ],
          },
          {
            id: "lsn_nx_5",
            slug: "idempotent-polar-webhooks",
            title: "Designing idempotent Polar webhooks",
            summary:
              "Verify Standard Webhooks signatures, deduplicate retries, handle partial vs. full refunds, and auto-cancel monthly plans on Lifetime upgrades.",
            duration: "16:20",
            durationSeconds: 980,
            youtubeId: YT.postgres,
            isFreePreview: true,
            videoStatus: "ready",
            whatYouLearn: [
              "Validate Standard Webhooks HMAC signatures on raw request bodies",
              "Store webhook-id keys to prevent double-processing on retries",
              "Cancel active monthly subscriptions immediately upon Lifetime purchase",
            ],
            markdownNotes:
              "Never trust the checkout success URL to unlock paid content. Persist each verified `webhook-id`, reconcile state idempotently, and return `500` on transient API errors so Polar retries cleanly.",
            codeSnippet: {
              filename: "app/api/webhooks/polar/route.ts",
              code: `const event = validateEvent(rawBody, headers, process.env.POLAR_WEBHOOK_SECRET!);

await db.insert(webhookEvents)
  .values({ id: webhookId, type: event.type, status: "processing" })
  .onConflictDoNothing();`,
            },
            resources: [
              {
                id: "res_nx_6",
                type: "file",
                title: "polar-webhook-handler.ts",
                meta: "26 KB · TS",
                url: "#download-webhook",
              },
              {
                id: "res_nx_7",
                type: "file",
                title: "entitlement-state-machine.pdf",
                meta: "1.1 MB · PDF",
                url: "#download-state",
              },
            ],
          },
          {
            id: "lsn_nx_6",
            slug: "signed-hls-video-delivery",
            title: "Short-lived signed URLs for adaptive HLS",
            summary:
              "Protect paid videos with per-segment URL signing, strict path-prefix validation, and rate limiting.",
            duration: "15:08",
            durationSeconds: 908,
            youtubeId: YT.docker,
            isFreePreview: false,
            videoStatus: "ready",
            whatYouLearn: [
              "Prevent arbitrary URL signing oracle vulnerabilities",
              "Sign HLS manifests and segment chunks dynamically with 5-minute TTLs",
              "Handle processing, ready, and failed transcode states cleanly",
            ],
            markdownNotes:
              "Always validate that the requested signing URL starts with your configured CDN endpoint plus the exact `lesson.videoPath` before issuing a signature.",
            resources: [
              {
                id: "res_nx_8",
                type: "file",
                title: "sign-video-route.ts",
                meta: "14 KB · TS",
                url: "#download-sign",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "crs_02",
    slug: "scalable-ui-design-systems",
    title: "Design Systems in Code",
    subtitle:
      "Token-driven Tailwind v4 and Shadcn libraries with dark and light parity.",
    description:
      "Build a cohesive, accessible component architecture in Tailwind CSS v4 and React 19 with layered semantic tokens, crisp typography scales, keyboard focus discipline, and zero visual drift.",
    thumbnail: "/images/course-design-systems.jpg",
    trailerYoutubeId: YT.tailwind,
    priceCents: 2500,
    polarProductId: "prod_polar_design_02",
    status: "published",
    level: "All Levels",
    category: "UI & Design Systems",
    topics: ["ui-design", "web-dev"],
    updatedAt: "Dec 2026",
    ordersCount: 112,
    sections: [
      {
        id: "sec_ds_1",
        title: "Token Architecture",
        lessons: [
          {
            id: "lsn_ds_1",
            slug: "semantic-tokens-tailwind-v4",
            title: "Semantic token architecture in Tailwind v4",
            summary:
              "Map primitive hues to semantic surface, ink, border, and state tokens using @theme inline and pure CSS custom properties.",
            duration: "09:40",
            durationSeconds: 580,
            youtubeId: YT.tailwind,
            isFreePreview: true,
            videoStatus: "ready",
            whatYouLearn: [
              "Structure :root and .dark variables so nested surfaces never clash",
              "Verify WCAG AA contrast ratios across elevated surfaces",
              "Eliminate hardcoded hex values across feature components",
            ],
            markdownNotes:
              "Define every theme-dependent surface, shadow, and button gradient as a CSS variable on `:root` and `.dark` so scoping a dark showcase section inside a light page works with zero selector hacks.",
            resources: [
              {
                id: "res_ds_1",
                type: "file",
                title: "obsidian-horizon-tokens.css",
                meta: "12 KB · CSS",
                url: "#download-tokens",
              },
            ],
          },
          {
            id: "lsn_ds_2",
            slug: "optical-typography-and-rhythm",
            title: "Optical typography scales & spacing rhythm",
            summary:
              "Pair geometric display sans with tabular monospace numerals for interfaces that scan effortlessly across viewports.",
            duration: "11:15",
            durationSeconds: 675,
            youtubeId: YT.react,
            isFreePreview: false,
            videoStatus: "ready",
            whatYouLearn: [
              "Apply optical letter-spacing floors without colliding display letters",
              "Use tabular-nums on prices, timers, and progress readouts",
              "Balance section spacing intentionally instead of uniform padding",
            ],
            markdownNotes:
              "Reserve monospace strictly for measurements, timestamps, prices, and code blocks — never as decorative styling on ordinary copy.",
            resources: [
              {
                id: "res_ds_2",
                type: "file",
                title: "type-scale-cheatsheet.pdf",
                meta: "920 KB · PDF",
                url: "#download-type",
              },
            ],
          },
        ],
      },
      {
        id: "sec_ds_2",
        title: "Accessible Primitives",
        lessons: [
          {
            id: "lsn_ds_3",
            slug: "composable-shadcn-variants",
            title: "Composable Shadcn variants with CVA",
            summary:
              "Design minimal, intentional variant APIs for buttons, badges, cards, and interactive disclosure panels.",
            duration: "13:05",
            durationSeconds: 785,
            youtubeId: YT.typescript,
            isFreePreview: false,
            videoStatus: "ready",
            whatYouLearn: [
              "Keep variant APIs focused (3–6 clear jobs, not 15 overlapping styles)",
              "Wire visible keyboard focus rings with ring-offset tokens",
              "Build smooth CSS grid-row accordions with reduced-motion parity",
            ],
            markdownNotes:
              "Every visual variant should map to a concrete product job: luminous for the single primary action, glass for secondary actions, and hairline surfaces for quiet operational chrome.",
            resources: [
              {
                id: "res_ds_3",
                type: "file",
                title: "ui-primitives-kit.zip",
                meta: "210 KB · ZIP",
                url: "#download-kit",
              },
            ],
          },
          {
            id: "lsn_ds_4",
            slug: "responsive-player-layouts",
            title: "Responsive multi-pane app layouts",
            summary:
              "Adapt dense 3-column desktop workspaces gracefully into touch-friendly mobile drawers without hiding critical actions.",
            duration: "10:50",
            durationSeconds: 650,
            youtubeId: YT.tailwind,
            isFreePreview: false,
            videoStatus: "ready",
            whatYouLearn: [
              "Re-prioritize primary media above sidebars on small screens",
              "Prevent horizontal overflow and clipped sticky headers",
              "Audit real desktop and mobile screenshots before shipping",
            ],
            markdownNotes:
              "Never collapse a desktop workspace blindly. On 390px viewports, place the active video first and move the full curriculum into a clean slide-over drawer.",
            resources: [],
          },
        ],
      },
    ],
  },
  {
    id: "crs_03",
    slug: "practical-ai-engineering",
    title: "Applied AI Engineering",
    subtitle:
      "Streaming workflows, structured outputs, retrieval, and evaluation loops.",
    description:
      "Move past brittle prompt demos and build reliable AI product features: typed structured outputs, hybrid retrieval over lesson transcripts, streaming UI states, and automated eval harnesses.",
    thumbnail: "/images/course-ai-systems.jpg",
    trailerYoutubeId: YT.ai,
    priceCents: 2500,
    polarProductId: "prod_polar_ai_03",
    status: "published",
    level: "Intermediate",
    category: "AI Engineering",
    topics: ["ai-engineering", "web-dev", "typescript"],
    updatedAt: "Dec 2026",
    ordersCount: 94,
    sections: [
      {
        id: "sec_ai_1",
        title: "Reliable Generation",
        lessons: [
          {
            id: "lsn_ai_1",
            slug: "eval-loops-before-prompt-tweaks",
            title: "Evaluation loops before prompt tweaks",
            summary:
              "Build a fast, repeatable rubric-based evaluation harness so every prompt or model change is measured against real edge cases.",
            duration: "12:30",
            durationSeconds: 750,
            youtubeId: YT.ai,
            isFreePreview: true,
            videoStatus: "ready",
            whatYouLearn: [
              "Collect golden test cases from real user queries",
              "Score accuracy, groundedness, and latency automatically",
              "Detect regressions in CI before deploying prompt edits",
            ],
            markdownNotes:
              "Tweaking prompts by eyeball introduces hidden regressions. Start with 25 realistic evaluation cases and a deterministic rubric before optimizing wording.",
            resources: [
              {
                id: "res_ai_1",
                type: "file",
                title: "eval-harness-starter.zip",
                meta: "185 KB · ZIP",
                url: "#download-evals",
              },
            ],
          },
          {
            id: "lsn_ai_2",
            slug: "typed-structured-outputs",
            title: "Typed structured outputs & schema validation",
            summary:
              "Guarantee valid JSON responses with Zod schemas, retry strategies, and graceful UI fallbacks.",
            duration: "14:15",
            durationSeconds: 855,
            youtubeId: YT.typescript,
            isFreePreview: false,
            videoStatus: "ready",
            whatYouLearn: [
              "Constrain model outputs cleanly using JSON Schema",
              "Stream partial objects safely into React UI components",
              "Handle rate limits and malformed responses gracefully",
            ],
            markdownNotes:
              "Always treat model output as untrusted external input — parse with Zod at the boundary and keep error recovery calm and actionable.",
            resources: [],
          },
        ],
      },
      {
        id: "sec_ai_2",
        title: "Retrieval & Streaming UX",
        lessons: [
          {
            id: "lsn_ai_3",
            slug: "rag-over-lesson-transcripts",
            title: "Grounded RAG over lesson transcripts",
            summary:
              "Chunk timestamped video transcripts, store vector embeddings in Postgres, and cite exact timestamps in tutor answers.",
            duration: "17:04",
            durationSeconds: 1024,
            youtubeId: YT.postgres,
            isFreePreview: false,
            videoStatus: "ready",
            whatYouLearn: [
              "Chunk transcripts by semantic boundaries with timestamp metadata",
              "Combine keyword + vector search for crisp technical recall",
              "Render clickable timestamp citations directly in chat replies",
            ],
            markdownNotes:
              "Preserving start/end seconds on every transcript chunk lets students jump straight to the exact moment in a lesson referenced by the AI tutor.",
            resources: [
              {
                id: "res_ai_2",
                type: "file",
                title: "transcript-rag-sql.sql",
                meta: "9 KB · SQL",
                url: "#download-rag",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "crs_04",
    slug: "typescript-type-level-mastery",
    title: "TypeScript Type-Level Mastery",
    subtitle:
      "Generics, discriminated unions, and end-to-end API type safety.",
    description:
      "Write TypeScript that catches entire classes of runtime bugs at compile time without unreadable type gymnastics — from strict domain state machines to typed route builders.",
    thumbnail: "/images/course-typescript.jpg",
    trailerYoutubeId: YT.typescript,
    priceCents: 2500,
    polarProductId: "prod_polar_ts_04",
    status: "published",
    level: "Advanced",
    category: "TypeScript & Architecture",
    topics: ["typescript", "web-dev", "backend"],
    updatedAt: "Nov 2026",
    ordersCount: 76,
    sections: [
      {
        id: "sec_ts_1",
        title: "Domain Modeling",
        lessons: [
          {
            id: "lsn_ts_1",
            slug: "illegal-states-unrepresentable",
            title: "Making illegal states unrepresentable",
            summary:
              "Replace tangled boolean flags with exhaustive discriminated unions for billing, media encoding, and async UI flows.",
            duration: "10:18",
            durationSeconds: 618,
            youtubeId: YT.typescript,
            isFreePreview: true,
            videoStatus: "ready",
            whatYouLearn: [
              "Eliminate impossible boolean combinations with tagged unions",
              "Enforce exhaustive switch handling via never assertions",
              "Keep error messages crisp and developer-friendly",
            ],
            markdownNotes:
              "Instead of `{ isLoading, isError, data }` where both `isLoading` and `isError` could be true simultaneously, model a single discriminated union.",
            codeSnippet: {
              filename: "lib/entitlement-state.ts",
              code: `export type AccessState =
  | { kind: "lifetime" }
  | { kind: "monthly"; periodEnd: Date; canceling: boolean }
  | { kind: "single"; courseIds: string[] }
  | { kind: "none" };`,
            },
            resources: [
              {
                id: "res_ts_1",
                type: "file",
                title: "union-exercises.zip",
                meta: "96 KB · ZIP",
                url: "#download-unions",
              },
            ],
          },
          {
            id: "lsn_ts_2",
            slug: "inferring-validators-with-zod",
            title: "Single-source validation & type inference",
            summary:
              "Derive Server Action payloads, form types, and API responses from one Zod schema with zero drift.",
            duration: "13:42",
            durationSeconds: 822,
            youtubeId: YT.react,
            isFreePreview: false,
            videoStatus: "ready",
            whatYouLearn: [
              "Share schemas cleanly across client forms and server actions",
              "Use branded types for IDs so courseId and lessonId never swap",
              "Format field errors consistently for accessible forms",
            ],
            markdownNotes:
              "Branded ID types cost zero runtime bytes while preventing subtle bugs when passing multiple UUID strings into helper functions.",
            resources: [],
          },
        ],
      },
      {
        id: "sec_ts_2",
        title: "Generic Utilities in Practice",
        lessons: [
          {
            id: "lsn_ts_3",
            slug: "typed-server-action-wrappers",
            title: "Building typed Server Action wrappers",
            summary:
              "Compose auth, Zod input parsing, and structured Result<T, E> returns into reusable action helpers.",
            duration: "15:10",
            durationSeconds: 910,
            youtubeId: YT.nextjs,
            isFreePreview: false,
            videoStatus: "ready",
            whatYouLearn: [
              "Preserve exact inferred parameter and return types through wrappers",
              "Distinguish expected validation errors from unexpected 500s",
              "Wire Sentry breadcrumbs cleanly on unhandled failures",
            ],
            markdownNotes:
              "Returning a typed `{ ok: true; data } | { ok: false; error }` result keeps client form error states predictable without relying on thrown strings.",
            resources: [],
          },
        ],
      },
    ],
  },
  {
    id: "crs_05",
    slug: "realtime-distributed-web-apps",
    title: "Real-Time & Distributed Web Apps",
    subtitle:
      "WebSockets, optimistic updates, presence, and conflict-safe state.",
    description:
      "Engineer snappy collaborative experiences with optimistic UI mutations, WebSocket reconnection backoff, server-sent events, and idempotent queue workers.",
    thumbnail: "/images/course-realtime.jpg",
    trailerYoutubeId: YT.websockets,
    priceCents: 2500,
    polarProductId: "prod_polar_rt_05",
    status: "published",
    level: "Advanced",
    category: "Backend & Realtime",
    topics: ["backend", "web-dev", "typescript"],
    updatedAt: "Nov 2026",
    ordersCount: 63,
    sections: [
      {
        id: "sec_rt_1",
        title: "Transport & Resilience",
        lessons: [
          {
            id: "lsn_rt_1",
            slug: "sse-vs-websockets-vs-polling",
            title: "Choosing SSE, WebSockets, or smart polling",
            summary:
              "Pick the simplest transport that fits your real-time latency budget without over-engineering infrastructure.",
            duration: "08:55",
            durationSeconds: 535,
            youtubeId: YT.websockets,
            isFreePreview: true,
            videoStatus: "ready",
            whatYouLearn: [
              "Use short polling cleanly for webhook settlement screens",
              "Stream unidirectional updates effortlessly with SSE",
              "Know when stateful WebSocket hubs actually pay off",
            ],
            markdownNotes:
              "Not every live screen needs a WebSocket server. A 15-second checkout confirmation screen is far simpler and more resilient with a lightweight status endpoint.",
            resources: [
              {
                id: "res_rt_1",
                type: "file",
                title: "transport-decision-matrix.pdf",
                meta: "680 KB · PDF",
                url: "#download-matrix",
              },
            ],
          },
          {
            id: "lsn_rt_2",
            slug: "optimistic-ui-with-rollbacks",
            title: "Optimistic mutations with clean rollbacks",
            summary:
              "Use React 19 useOptimistic for instant toggles, drag-and-drop reorders, and automatic recovery on network failure.",
            duration: "14:28",
            durationSeconds: 868,
            youtubeId: YT.react,
            isFreePreview: false,
            videoStatus: "ready",
            whatYouLearn: [
              "Make lesson completion and curriculum reordering feel instant",
              "Reconcile server truth cleanly without flickering state",
              "Surface clear retry toasts when offline mutations fail",
            ],
            markdownNotes:
              "Optimistic updates shine on low-risk, high-frequency actions like marking a lesson complete or reordering sections in an admin studio.",
            resources: [],
          },
        ],
      },
    ],
  },
  {
    id: "crs_06",
    slug: "testing-ci-production-observability",
    title: "Testing & Production Observability",
    subtitle:
      "Vitest domain suites, Playwright E2E flows, and actionable Sentry alerts.",
    description:
      "Ship with confidence by testing the code that actually breaks businesses — billing state machines, authorization boundaries, end-to-end checkout paths, and clean Sentry instrumentation.",
    thumbnail: "/images/course-testing.jpg",
    trailerYoutubeId: YT.testing,
    priceCents: 2500,
    polarProductId: "prod_polar_test_06",
    status: "published",
    level: "Intermediate",
    category: "Testing & Observability",
    topics: ["testing", "web-dev", "backend"],
    updatedAt: "Dec 2026",
    ordersCount: 51,
    sections: [
      {
        id: "sec_qa_1",
        title: "High-Leverage Testing",
        lessons: [
          {
            id: "lsn_qa_1",
            slug: "testing-entitlement-matrices",
            title: "Testing billing & access rules with Vitest",
            summary:
              "Turn complex access rules and webhook transitions into fast, deterministic unit tests that run in under 200ms.",
            duration: "11:12",
            durationSeconds: 672,
            youtubeId: YT.testing,
            isFreePreview: true,
            videoStatus: "ready",
            whatYouLearn: [
              "Test every combination of preview, monthly, lifetime, and refund states",
              "Verify webhook idempotency and out-of-order delivery safety",
              "Keep pure domain logic decoupled from HTTP and DB mocks",
            ],
            markdownNotes:
              "When your core entitlement check is a pure function, you can cover 100% of billing edge cases in milliseconds without spinning up a browser.",
            resources: [
              {
                id: "res_qa_1",
                type: "file",
                title: "entitlements-vitest-suite.ts",
                meta: "16 KB · TS",
                url: "#download-vitest",
              },
            ],
          },
          {
            id: "lsn_qa_2",
            slug: "playwright-critical-user-journeys",
            title: "Playwright E2E tests for core journeys",
            summary:
              "Verify free preview playback, paywall gating, admin CRUD, and role enforcement end-to-end without flaky selectors.",
            duration: "15:30",
            durationSeconds: 930,
            youtubeId: YT.docker,
            isFreePreview: false,
            videoStatus: "ready",
            whatYouLearn: [
              "Write resilient role-based locators instead of brittle CSS paths",
              "Assert that non-admin users receive 403/404 on admin routes",
              "Capture trace artifacts on CI failures for instant debugging",
            ],
            markdownNotes:
              "Focus Playwright suites on revenue and security boundaries rather than duplicating unit tests for every minor component variant.",
            resources: [],
          },
          {
            id: "lsn_qa_3",
            slug: "sentry-nextjs-16-instrumentation",
            title: "Sentry instrumentation for Next.js 16",
            summary:
              "Wire instrumentation.ts, instrumentation-client.ts, and structured webhook error tagging without leaking user PII.",
            duration: "09:48",
            durationSeconds: 588,
            youtubeId: YT.nextjs,
            isFreePreview: false,
            videoStatus: "ready",
            whatYouLearn: [
              "Capture Server Component and Route Handler errors via onRequestError",
              "Tag webhook failures with event IDs for rapid triage",
              "Scrub sensitive headers and tokens before events leave the server",
            ],
            markdownNotes:
              "Good observability alerts you when a Polar cancellation or video signing call fails — long before a student emails support.",
            resources: [],
          },
        ],
      },
    ],
  },
  // ============================================================================
  // ADDITIONAL PLATFORM COURSES (PRODUCT, DESIGN, MOBILE, CLOUD, DATA, SECURITY, LEADERSHIP)
  // ============================================================================
  ...[
    {
      id: "crs_07",
      slug: "product-management-fundamentals",
      title: "Product Management for Tech Teams",
      subtitle:
        "Roadmaps, ruthless prioritization, PRDs, and shipping measurable user outcomes.",
      description:
        "Learn how top product managers align engineering, design, and business goals — from writing crisp one-page specs to running high-signal discovery and launch retrospectives.",
      thumbnail: "/images/course-design-systems.jpg",
      trailerYoutubeId: YT.product,
      priceCents: 2900,
      level: "All Levels" as const,
      category: "Product Management",
      topics: ["product-mgmt", "leadership"] as TopicId[],
      ordersCount: 132,
      lessons: [
        {
          slug: "writing-high-signal-prds",
          title: "Writing concise one-page product specs",
          summary:
            "Replace bloated 20-page docs with clear problem statements, non-goals, and acceptance criteria engineers love.",
          duration: "09:42",
          durationSeconds: 582,
          youtubeId: YT.product,
          isFreePreview: true,
        },
        {
          slug: "prioritization-beyond-rice",
          title: "Prioritization frameworks that work in real sprints",
          summary:
            "Balance customer requests, technical debt, and strategic bets without getting trapped in spreadsheet theater.",
          duration: "13:15",
          durationSeconds: 795,
          youtubeId: YT.systemDesign,
          isFreePreview: false,
        },
        {
          slug: "shipping-and-measuring-outcomes",
          title: "Launch checklists & post-release outcome reviews",
          summary:
            "Define leading adoption metrics before launch day and decide objectively when to iterate or cut scope.",
          duration: "11:20",
          durationSeconds: 680,
          youtubeId: YT.sql,
          isFreePreview: false,
        },
      ],
    },
    {
      id: "crs_08",
      slug: "saas-pricing-monetization-strategy",
      title: "SaaS Pricing & Monetization Strategy",
      subtitle:
        "Packaging tiers, value metrics, annual vs. lifetime offers, and churn reduction.",
      description:
        "Design pricing pages and billing tiers that convert without dark patterns. Model single-purchase, subscription, and lifetime plans using real unit economics.",
      thumbnail: "/images/course-fullstack.jpg",
      trailerYoutubeId: YT.product,
      priceCents: 3500,
      level: "Intermediate" as const,
      category: "Product Management",
      topics: ["product-mgmt", "data-analytics"] as TopicId[],
      ordersCount: 84,
      lessons: [
        {
          slug: "choosing-your-value-metric",
          title: "Choosing a pricing metric customers understand",
          summary:
            "Compare flat-rate, seat-based, usage-based, and hybrid pricing models with real SaaS case studies.",
          duration: "10:30",
          durationSeconds: 630,
          youtubeId: YT.product,
          isFreePreview: true,
        },
        {
          slug: "designing-high-converting-pricing-pages",
          title: "Structuring 3-tier pricing pages without cognitive overload",
          summary:
            "Anchor your flagship tier cleanly, use progressive disclosure for feature lists, and remove friction at checkout.",
          duration: "12:05",
          durationSeconds: 725,
          youtubeId: YT.figma,
          isFreePreview: false,
        },
      ],
    },
    {
      id: "crs_09",
      slug: "product-discovery-user-research",
      title: "Product Discovery & Customer Interviews",
      subtitle:
        "Validate ideas before writing code with structured user interviews and prototypes.",
      description:
        "Stop building features nobody adopts. Run unbiased customer interviews, synthesize patterns fast, and test low-cost prototypes in days instead of quarters.",
      thumbnail: "/images/course-ai-systems.jpg",
      trailerYoutubeId: YT.product,
      priceCents: 1900,
      level: "Beginner" as const,
      category: "Product Management",
      topics: ["product-mgmt", "ui-design"] as TopicId[],
      ordersCount: 68,
      lessons: [
        {
          slug: "asking-unbiased-interview-questions",
          title: "Asking questions that uncover real behavior",
          summary:
            "Avoid leading hypotheticals and extract concrete stories about past workflows and willingness to pay.",
          duration: "08:50",
          durationSeconds: 530,
          youtubeId: YT.product,
          isFreePreview: true,
        },
        {
          slug: "synthesizing-research-into-roadmap",
          title: "Turning interview notes into clear product bets",
          summary:
            "Map recurring friction points into an opportunity solution tree the whole team can rally behind.",
          duration: "11:40",
          durationSeconds: 700,
          youtubeId: YT.figma,
          isFreePreview: false,
        },
      ],
    },
    {
      id: "crs_10",
      slug: "figma-to-production-ui",
      title: "Figma to Production Interface Craft",
      subtitle:
        "Auto-layout grids, optical alignment, design handoff, and pixel-true React code.",
      description:
        "Bridge the gap between visual design and frontend implementation. Translate Figma components, spacing rhythms, and color systems cleanly into production React & Tailwind.",
      thumbnail: "/images/course-design-systems.jpg",
      trailerYoutubeId: YT.figma,
      priceCents: 2900,
      level: "All Levels" as const,
      category: "UI & Design",
      topics: ["ui-design", "web-dev"] as TopicId[],
      ordersCount: 119,
      lessons: [
        {
          slug: "auto-layout-to-flexbox-grid",
          title: "Mapping Figma Auto Layout cleanly to CSS Grid & Flex",
          summary:
            "Structure Figma frames so spacing tokens, constraints, and responsive breakpoints map 1:1 to code.",
          duration: "10:12",
          durationSeconds: 612,
          youtubeId: YT.figma,
          isFreePreview: true,
        },
        {
          slug: "optical-balance-and-micro-states",
          title: "Optical alignment, hover states & empty states",
          summary:
            "Master the small craft details — icon alignment, focus rings, skeletons, and loading states — that separate senior UI work.",
          duration: "14:05",
          durationSeconds: 845,
          youtubeId: YT.tailwind,
          isFreePreview: false,
        },
      ],
    },
    {
      id: "crs_11",
      slug: "interaction-motion-design-web",
      title: "Interaction & Motion Design for the Web",
      subtitle:
        "Spring physics, CSS transitions, scroll choreography, and reduced-motion accessibility.",
      description:
        "Use purposeful motion to clarify spatial continuity, state transitions, and direct manipulation without hurting frame rates or overwhelming users.",
      thumbnail: "/images/course-realtime.jpg",
      trailerYoutubeId: YT.tailwind,
      priceCents: 2500,
      level: "Intermediate" as const,
      category: "UI & Design",
      topics: ["ui-design", "web-dev"] as TopicId[],
      ordersCount: 73,
      lessons: [
        {
          slug: "easing-curves-and-timing-budgets",
          title: "Easing curves, duration budgets & GPU-safe properties",
          summary:
            "Choose natural exponential ease-out curves and animate transform/opacity cleanly at 60–120fps.",
          duration: "09:28",
          durationSeconds: 568,
          youtubeId: YT.tailwind,
          isFreePreview: true,
        },
        {
          slug: "accessible-reduced-motion-patterns",
          title: "Designing respectful reduced-motion fallbacks",
          summary:
            "Honor prefers-reduced-motion across accordions, modals, and hero animations without losing state clarity.",
          duration: "10:45",
          durationSeconds: 645,
          youtubeId: YT.react,
          isFreePreview: false,
        },
      ],
    },
    {
      id: "crs_12",
      slug: "react-native-expo-ship",
      title: "React Native & Expo: Ship to Both Stores",
      subtitle:
        "Expo Router navigation, native gestures, push notifications, and EAS builds.",
      description:
        "Build smooth, native-feeling iOS and Android applications using TypeScript, Expo Router, Reanimated gestures, offline caching, and automated App Store & Play Store releases.",
      thumbnail: "/images/course-realtime.jpg",
      trailerYoutubeId: YT.mobile,
      priceCents: 3900,
      level: "Intermediate" as const,
      category: "Mobile Development",
      topics: ["mobile-dev", "web-dev", "typescript"] as TopicId[],
      ordersCount: 105,
      lessons: [
        {
          slug: "expo-router-file-based-navigation",
          title: "File-based native navigation with Expo Router",
          summary:
            "Set up tab bars, modal sheets, deep links, and typed route parameters shared across iOS and Android.",
          duration: "12:40",
          durationSeconds: 760,
          youtubeId: YT.mobile,
          isFreePreview: true,
        },
        {
          slug: "reanimated-60fps-gestures",
          title: "UI-thread animations & swipe gestures with Reanimated",
          summary:
            "Keep bottom sheets, pull-to-refresh, and card transitions silky smooth on mid-range devices.",
          duration: "15:18",
          durationSeconds: 918,
          youtubeId: YT.react,
          isFreePreview: false,
        },
      ],
    },
    {
      id: "crs_13",
      slug: "modern-react-performance-internals",
      title: "React 19 Performance & Rendering Internals",
      subtitle:
        "React Compiler, Server Components, transitions, and profiling real bottlenecks.",
      description:
        "Understand how React 19 schedules renders, streams Suspense boundaries, and optimizes components automatically — and diagnose real INP/LCP slowdowns with DevTools.",
      thumbnail: "/images/course-typescript.jpg",
      trailerYoutubeId: YT.react,
      priceCents: 3500,
      level: "Advanced" as const,
      category: "Web Development",
      topics: ["web-dev", "typescript"] as TopicId[],
      ordersCount: 91,
      lessons: [
        {
          slug: "profiling-wasted-renders",
          title: "Profiling real bottlenecks in React DevTools",
          summary:
            "Measure commit flamegraphs, isolate expensive subtrees, and fix layout thrashing before touching memoization.",
          duration: "11:55",
          durationSeconds: 715,
          youtubeId: YT.react,
          isFreePreview: true,
        },
        {
          slug: "concurrent-transitions-and-suspense",
          title: "Keep inputs responsive with useTransition & Suspense",
          summary:
            "Prevent heavy filter and search lists from blocking typing while keeping visual feedback instantaneous.",
          duration: "13:50",
          durationSeconds: 830,
          youtubeId: YT.nextjs,
          isFreePreview: false,
        },
      ],
    },
    {
      id: "crs_14",
      slug: "modern-css-layout-mastery",
      title: "Modern CSS Grid, Container Queries & Subgrid",
      subtitle:
        "Responsive layouts that adapt to components instead of brittle viewport hacks.",
      description:
        "Master modern CSS architecture: intrinsic sizing, Subgrid alignment, Container Queries, :has() selectors, and fluid typography scales that work cleanly across every screen.",
      thumbnail: "/images/course-design-systems.jpg",
      trailerYoutubeId: YT.tailwind,
      priceCents: 1900,
      level: "Beginner" as const,
      category: "Web Development",
      topics: ["web-dev", "ui-design"] as TopicId[],
      ordersCount: 127,
      lessons: [
        {
          slug: "intrinsic-grid-and-subgrid",
          title: "Aligning complex cards effortlessly with Subgrid",
          summary:
            "Keep titles, descriptions, and card footers perfectly aligned across multi-column rows without fixed heights.",
          duration: "09:15",
          durationSeconds: 555,
          youtubeId: YT.tailwind,
          isFreePreview: true,
        },
        {
          slug: "container-queries-in-practice",
          title: "Component-driven responsiveness with Container Queries",
          summary:
            "Build reusable cards and sidebars that adapt cleanly to their parent slot regardless of screen width.",
          duration: "10:40",
          durationSeconds: 640,
          youtubeId: YT.figma,
          isFreePreview: false,
        },
      ],
    },
    {
      id: "crs_15",
      slug: "system-design-high-scale-web",
      title: "Practical System Design for Web Engineers",
      subtitle:
        "Caching tiers, rate limiting, queues, idempotency, and graceful degradation.",
      description:
        "Move beyond whiteboard buzzwords and design reliable web architectures that survive traffic spikes, third-party outages, and multi-region latency.",
      thumbnail: "/images/course-fullstack.jpg",
      trailerYoutubeId: YT.systemDesign,
      priceCents: 4500,
      level: "Advanced" as const,
      category: "Backend & Systems",
      topics: ["backend", "cloud-devops", "leadership"] as TopicId[],
      ordersCount: 141,
      lessons: [
        {
          slug: "caching-layers-and-invalidation",
          title: "Multi-layer caching & safe invalidation strategies",
          summary:
            "Design CDN, application, and database caching without serving stale user-private data.",
          duration: "14:22",
          durationSeconds: 862,
          youtubeId: YT.systemDesign,
          isFreePreview: true,
        },
        {
          slug: "queues-backpressure-and-retries",
          title: "Background jobs, idempotency keys & dead-letter queues",
          summary:
            "Handle webhook bursts and slow external APIs gracefully with exponential backoff and retry isolation.",
          duration: "16:10",
          durationSeconds: 970,
          youtubeId: YT.caching,
          isFreePreview: false,
        },
      ],
    },
    {
      id: "crs_16",
      slug: "docker-kubernetes-production-deployments",
      title: "Docker, Containers & Cloud Deployments",
      subtitle:
        "Multi-stage Dockerfiles, health checks, zero-downtime rollouts, and CI pipelines.",
      description:
        "Package Node.js and full-stack apps into lean, secure container images and deploy them reliably across cloud providers with automated health probes and rollback safety.",
      thumbnail: "/images/course-testing.jpg",
      trailerYoutubeId: YT.docker,
      priceCents: 2900,
      level: "Intermediate" as const,
      category: "Cloud & DevOps",
      topics: ["cloud-devops", "backend"] as TopicId[],
      ordersCount: 88,
      lessons: [
        {
          slug: "lean-multistage-dockerfiles",
          title: "Building lean, secure multi-stage Node.js images",
          summary:
            "Cut image sizes by 80%, run as non-root users, and cache dependency layers for fast CI builds.",
          duration: "11:05",
          durationSeconds: 665,
          youtubeId: YT.docker,
          isFreePreview: true,
        },
        {
          slug: "zero-downtime-kubernetes-rollouts",
          title: "Readiness probes & zero-downtime rolling updates",
          summary:
            "Drain in-flight HTTP requests gracefully and automatically halt bad deployments before users notice.",
          duration: "14:48",
          durationSeconds: 888,
          youtubeId: YT.kubernetes,
          isFreePreview: false,
        },
      ],
    },
    {
      id: "crs_17",
      slug: "postgres-query-tuning-indexing",
      title: "PostgreSQL Indexing & Query Performance",
      subtitle:
        "EXPLAIN ANALYZE, composite B-Tree indexes, connection pooling, and lock-free migrations.",
      description:
        "Turn slow, expensive database queries into sub-10ms reads. Master Postgres execution plans, partial indexes, PgBouncer pooling, and zero-lock schema updates.",
      thumbnail: "/images/course-fullstack.jpg",
      trailerYoutubeId: YT.postgres,
      priceCents: 3500,
      level: "Advanced" as const,
      category: "Backend & Systems",
      topics: ["backend", "data-analytics", "cloud-devops"] as TopicId[],
      ordersCount: 97,
      lessons: [
        {
          slug: "reading-explain-analyze",
          title: "Reading EXPLAIN ANALYZE like a database engineer",
          summary:
            "Spot sequential scans, nested loop blowups, and high buffer reads in seconds.",
          duration: "13:12",
          durationSeconds: 792,
          youtubeId: YT.postgres,
          isFreePreview: true,
        },
        {
          slug: "composite-and-partial-indexes",
          title: "Designing composite & partial indexes for real workloads",
          summary:
            "Order multi-column index keys accurately and keep write overhead low on high-churn tables.",
          duration: "15:04",
          durationSeconds: 904,
          youtubeId: YT.sql,
          isFreePreview: false,
        },
      ],
    },
    {
      id: "crs_18",
      slug: "sql-analytics-product-metrics",
      title: "SQL Analytics & Product Metrics",
      subtitle:
        "Window functions, retention cohorts, conversion funnels, and clean executive dashboards.",
      description:
        "Answer hard product questions directly from your database. Write crisp SQL for activation funnels, 30-day retention cohorts, MRR expansion, and course drop-off analysis.",
      thumbnail: "/images/course-ai-systems.jpg",
      trailerYoutubeId: YT.sql,
      priceCents: 2500,
      level: "Beginner" as const,
      category: "Data & Analytics",
      topics: ["data-analytics", "product-mgmt", "backend"] as TopicId[],
      ordersCount: 114,
      lessons: [
        {
          slug: "ctes-and-window-functions",
          title: "Mastering CTEs and SQL window functions",
          summary:
            "Compute running totals, user session rankings, and period-over-period growth cleanly in one query.",
          duration: "11:30",
          durationSeconds: 690,
          youtubeId: YT.sql,
          isFreePreview: true,
        },
        {
          slug: "building-retention-cohorts-in-sql",
          title: "Building weekly retention & drop-off cohorts",
          summary:
            "Measure exactly where students or SaaS users drop off so product improvements target real bottlenecks.",
          duration: "14:15",
          durationSeconds: 855,
          youtubeId: YT.postgres,
          isFreePreview: false,
        },
      ],
    },
    {
      id: "crs_19",
      slug: "python-data-pipelines-automation",
      title: "Python Automation & Data Pipelines",
      subtitle:
        "Typed Python, async API ingestion, data cleaning, and scheduled ETL jobs.",
      description:
        "Automate repetitive reporting, ingest messy APIs cleanly with Pydantic validation, and ship reliable scheduled data workflows in modern Python.",
      thumbnail: "/images/course-ai-systems.jpg",
      trailerYoutubeId: YT.python,
      priceCents: 2900,
      level: "Intermediate" as const,
      category: "Data & Analytics",
      topics: ["data-analytics", "ai-engineering", "backend"] as TopicId[],
      ordersCount: 82,
      lessons: [
        {
          slug: "modern-python-project-tooling",
          title: "Fast, typed Python workflows with uv & Pydantic",
          summary:
            "Set up reproducible environments, strict schema validation, and fast async HTTP clients.",
          duration: "10:15",
          durationSeconds: 615,
          youtubeId: YT.python,
          isFreePreview: true,
        },
        {
          slug: "idempotent-etl-schedules",
          title: "Writing idempotent batch ingestion pipelines",
          summary:
            "Handle partial API failures, pagination checkpoints, and safe upserts into Postgres.",
          duration: "13:45",
          durationSeconds: 825,
          youtubeId: YT.postgres,
          isFreePreview: false,
        },
      ],
    },
    {
      id: "crs_20",
      slug: "web-application-security-owasp",
      title: "Web Security, Auth & OWASP Defenses",
      subtitle:
        "Session security, CSRF, XSS sanitization, IDOR prevention, and secret hygiene.",
      description:
        "Audit your web apps like a security engineer. Prevent authorization bypasses, signing oracles, webhook spoofing, and injection attacks with practical code-level patterns.",
      thumbnail: "/images/course-testing.jpg",
      trailerYoutubeId: YT.security,
      priceCents: 3500,
      level: "Intermediate" as const,
      category: "Security & Testing",
      topics: ["security", "backend", "web-dev"] as TopicId[],
      ordersCount: 99,
      lessons: [
        {
          slug: "preventing-idor-and-broken-access",
          title: "Eliminating IDOR & broken server authorization",
          summary:
            "Enforce ownership checks at the data boundary so client-supplied IDs can never leak private records.",
          duration: "12:08",
          durationSeconds: 728,
          youtubeId: YT.security,
          isFreePreview: true,
        },
        {
          slug: "securing-webhooks-and-signed-urls",
          title: "HMAC webhook verification & safe URL signing",
          summary:
            "Protect billing callbacks and private media links against replay attacks and prefix bypasses.",
          duration: "13:34",
          durationSeconds: 814,
          youtubeId: YT.auth,
          isFreePreview: false,
        },
      ],
    },
    {
      id: "crs_21",
      slug: "staff-engineering-technical-leadership",
      title: "Staff Engineering & Technical Leadership",
      subtitle:
        "RFCs, architectural trade-offs, mentoring senior devs, and cross-team alignment.",
      description:
        "Step into technical leadership without losing your engineering edge. Drive clear architecture decisions, write persuasive RFCs, and raise quality bars across teams.",
      thumbnail: "/images/course-typescript.jpg",
      trailerYoutubeId: YT.systemDesign,
      priceCents: 3900,
      level: "Advanced" as const,
      category: "Tech Leadership",
      topics: ["leadership", "product-mgmt", "backend"] as TopicId[],
      ordersCount: 79,
      lessons: [
        {
          slug: "writing-rfcs-that-drive-alignment",
          title: "Writing architecture RFCs that get real decisions",
          summary:
            "Frame options, explicit trade-offs, and reversible vs. one-way door risks so teams align fast.",
          duration: "11:25",
          durationSeconds: 685,
          youtubeId: YT.systemDesign,
          isFreePreview: true,
        },
        {
          slug: "raising-code-review-and-quality-bars",
          title: "High-leverage code reviews & engineering standards",
          summary:
            "Focus review feedback on boundaries, failure modes, and maintainability instead of style nitpicks.",
          duration: "12:50",
          durationSeconds: 770,
          youtubeId: YT.product,
          isFreePreview: false,
        },
      ],
    },
  ].map<MockCourse>((item, idx) => ({
    id: item.id,
    slug: item.slug,
    title: item.title,
    subtitle: item.subtitle,
    description: item.description,
    thumbnail: item.thumbnail,
    trailerYoutubeId: item.trailerYoutubeId,
    priceCents: item.priceCents,
    polarProductId: `prod_polar_${item.slug.slice(0, 14)}_${idx + 7}`,
    status: "published",
    level: item.level,
    category: item.category,
    topics: item.topics,
    updatedAt: "Dec 2026",
    ordersCount: item.ordersCount,
    sections: [
      {
        id: `sec_${item.id}_1`,
        title: "Core Curriculum",
        lessons: item.lessons.map((l, lIdx) => ({
          id: `lsn_${item.id}_${lIdx + 1}`,
          slug: l.slug,
          title: l.title,
          summary: l.summary,
          duration: l.duration,
          durationSeconds: l.durationSeconds,
          youtubeId: l.youtubeId,
          isFreePreview: l.isFreePreview,
          videoStatus: "ready",
          whatYouLearn: [
            `Apply practical patterns from ${item.title}`,
            l.summary,
            "Avoid common production pitfalls with concrete checklists",
          ],
          markdownNotes: `${l.summary} Follow along with the downloadable lesson template and adapt the patterns directly to your own projects.`,
          resources: [
            {
              id: `res_${item.id}_${lIdx + 1}`,
              type: "file",
              title: `${l.slug}-guide.pdf`,
              meta: "1.2 MB · PDF",
              url: `#download-${l.slug}`,
            },
          ],
        })),
      },
    ],
  })),
];

export const MOCK_STUDENTS: MockStudent[] = [
  {
    id: "usr_01",
    name: "Marcus Chen",
    email: "marcus@linearitylabs.dev",
    avatar: "/images/avatars/avatar-marcus.jpg",
    joinedAt: "Oct 12, 2026",
    tier: "lifetime",
    ownedCourseSlugs: MOCK_COURSES.map((c) => c.slug),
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
    ownedCourseSlugs: MOCK_COURSES.map((c) => c.slug),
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
    ownedCourseSlugs: MOCK_COURSES.map((c) => c.slug),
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
    ownedCourseSlugs: MOCK_COURSES.map((c) => c.slug),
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

// Helpers
export function getAllLessonsForCourse(course: MockCourse): (MockLesson & {
  sectionTitle: string;
  globalIndex: number;
})[] {
  const flat: (MockLesson & { sectionTitle: string; globalIndex: number })[] =
    [];
  let idx = 1;
  for (const section of course.sections) {
    for (const lesson of section.lessons) {
      flat.push({ ...lesson, sectionTitle: section.title, globalIndex: idx++ });
    }
  }
  return flat;
}

export function getCourseDurationLabel(course: MockCourse): string {
  const totalSec = course.sections
    .flatMap((s) => s.lessons)
    .reduce((acc, l) => acc + l.durationSeconds, 0);
  const mins = Math.round(totalSec / 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function getCourseBySlug(slug: string): MockCourse | undefined {
  return MOCK_COURSES.find((c) => c.slug === slug);
}

export function getCourseById(id: string): MockCourse | undefined {
  return MOCK_COURSES.find((c) => c.id === id);
}

export function canAccessLessonMock(
  mode: DemoAccessMode,
  courseSlug: string,
  lesson: MockLesson,
  ownedSingleSlugs: string[]
): boolean {
  if (lesson.isFreePreview) return true;
  if (mode === "admin" || mode === "lifetime" || mode === "monthly") return true;
  if (mode === "single" && ownedSingleSlugs.includes(courseSlug)) return true;
  return false;
}

export function ownsCourseMock(
  mode: DemoAccessMode,
  courseSlug: string,
  ownedSingleSlugs: string[]
): boolean {
  if (mode === "admin" || mode === "lifetime" || mode === "monthly") return true;
  if (mode === "single" && ownedSingleSlugs.includes(courseSlug)) return true;
  return false;
}
