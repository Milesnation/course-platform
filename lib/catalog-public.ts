export type CourseStatus = "published" | "draft" | "archived";
export type VideoStatus = "ready" | "processing" | "none";
export type ResourceType = "file" | "link";
export type DemoAccessMode =
  | "visitor"
  | "single"
  | "monthly"
  | "lifetime"
  | "admin";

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
  {
    "id": "web-dev",
    "label": "Web Development"
  },
  {
    "id": "product-mgmt",
    "label": "Product Management"
  },
  {
    "id": "ui-design",
    "label": "UI & Design"
  },
  {
    "id": "ai-engineering",
    "label": "AI & Machine Learning"
  },
  {
    "id": "backend",
    "label": "Backend & Systems"
  },
  {
    "id": "cloud-devops",
    "label": "Cloud & DevOps"
  },
  {
    "id": "mobile-dev",
    "label": "Mobile Development"
  },
  {
    "id": "data-analytics",
    "label": "Data & Analytics"
  },
  {
    "id": "security",
    "label": "Security & Testing"
  },
  {
    "id": "leadership",
    "label": "Tech Leadership"
  }
];

export interface PublicLessonSummary {
  id: string;
  slug: string;
  title: string;
  summary: string;
  duration: string;
  durationSeconds: number;
  isFreePreview: boolean;
  videoStatus: VideoStatus;
}

export interface PublicSectionSummary {
  id: string;
  title: string;
  lessons: PublicLessonSummary[];
}

export interface PublicCourse {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  thumbnail: string;
  trailerYoutubeId: string;
  trailerVideoUrl?: string;
  priceCents: number;
  polarProductId: string;
  status: CourseStatus;
  level: "Beginner" | "Intermediate" | "Advanced" | "All Levels";
  category: string;
  topics: TopicId[];
  updatedAt: string;
  ordersCount: number;
  sections: PublicSectionSummary[];
}

export interface LessonResourceItem {
  id: string;
  type: ResourceType;
  title: string;
  meta: string;
  /** Only populated for external link resources; file resources download via /api/media/download/[id] */
  url?: string;
}

export interface LessonPlayerData extends PublicLessonSummary {
  /** Authoritative server-computed access flag; protected fields are omitted when false */
  authorizedOnServer: boolean;
  /** Stored playback resume timestamp in seconds for the authenticated student */
  initialWatchedSeconds?: number;
  youtubeId?: string;
  /** Unsigned base ImageKit HLS manifest URL (signed per-request via /api/media/sign-video) */
  hlsManifestUrl?: string;
  /** Short-lived signed ImageKit direct video fallback URL (only serialized when authorizedOnServer is true) */
  signedVideoUrl?: string;
  whatYouLearn?: string[];
  markdownNotes?: string;
  codeSnippet?: {
    filename: string;
    code: string;
  };
  resources?: LessonResourceItem[];
}

/**
 * Public catalog metadata safe to import in client components and serialize
 * to unauthenticated visitors. Contains zero protected lesson videos, notes,
 * code snippets, or downloadable resource URLs.
 */
export const PUBLIC_COURSES: PublicCourse[] = [
  {
    "id": "crs_01",
    "slug": "fullstack-nextjs-architecture",
    "title": "Production Next.js & Postgres",
    "subtitle": "App Router caching, Drizzle migrations, and webhook-driven billing.",
    "description": "Architect a production full-stack application from schema design to idempotent payment webhooks, streaming React Server Components, and zero-downtime Postgres migrations on Neon.",
    "thumbnail": "/images/course-fullstack.jpg",
    "trailerYoutubeId": "Sklc_fQBmcs",
    "priceCents": 2500,
    "polarProductId": "prod_polar_nextjs_01",
    "status": "published",
    "level": "Intermediate",
    "category": "Web Development",
    "topics": [
      "web-dev",
      "backend",
      "typescript"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 148,
    "sections": [
      {
        "id": "sec_nx_1",
        "title": "Getting Started",
        "lessons": [
          {
            "id": "lsn_nx_1",
            "slug": "course-architecture-overview",
            "title": "Course architecture overview",
            "summary": "Walk through the full production topology: Next.js App Router, Neon Postgres, Drizzle ORM, and server-side entitlements.",
            "duration": "06:24",
            "durationSeconds": 384,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_nx_2",
            "slug": "neon-drizzle-schema-design",
            "title": "Neon Postgres & Drizzle schema design",
            "summary": "Model courses, sections, lessons, and normalized entitlements with strict foreign keys and safe deletion constraints.",
            "duration": "11:45",
            "durationSeconds": 705,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_nx_3",
            "slug": "cache-components-and-suspense",
            "title": "Cache Components & Suspense boundaries",
            "summary": "Master Next.js 16 Cache Components, tag-based revalidation with updateTag, and streaming dynamic shells.",
            "duration": "12:18",
            "durationSeconds": 738,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      },
      {
        "id": "sec_nx_2",
        "title": "Auth, Billing & Webhooks",
        "lessons": [
          {
            "id": "lsn_nx_4",
            "slug": "setting-up-authentication",
            "title": "Setting up server-first authentication",
            "summary": "Configure session verification, optimistic route guards in proxy.ts, and database-backed admin role enforcement.",
            "duration": "14:10",
            "durationSeconds": 850,
            "isFreePreview": false,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_nx_5",
            "slug": "idempotent-polar-webhooks",
            "title": "Designing idempotent Polar webhooks",
            "summary": "Verify Standard Webhooks signatures, deduplicate retries, handle partial vs. full refunds, and auto-cancel monthly plans on Lifetime upgrades.",
            "duration": "16:20",
            "durationSeconds": 980,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_nx_6",
            "slug": "signed-hls-video-delivery",
            "title": "Short-lived signed URLs for adaptive HLS",
            "summary": "Protect paid videos with per-segment URL signing, strict path-prefix validation, and rate limiting.",
            "duration": "15:08",
            "durationSeconds": 908,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_02",
    "slug": "scalable-ui-design-systems",
    "title": "Design Systems in Code",
    "subtitle": "Token-driven Tailwind v4 and Shadcn libraries with dark and light parity.",
    "description": "Build a cohesive, accessible component architecture in Tailwind CSS v4 and React 19 with layered semantic tokens, crisp typography scales, keyboard focus discipline, and zero visual drift.",
    "thumbnail": "/images/course-design-systems.jpg",
    "trailerYoutubeId": "mr15Xzb1Ook",
    "priceCents": 2500,
    "polarProductId": "prod_polar_design_02",
    "status": "published",
    "level": "All Levels",
    "category": "UI & Design Systems",
    "topics": [
      "ui-design",
      "web-dev"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 112,
    "sections": [
      {
        "id": "sec_ds_1",
        "title": "Token Architecture",
        "lessons": [
          {
            "id": "lsn_ds_1",
            "slug": "semantic-tokens-tailwind-v4",
            "title": "Semantic token architecture in Tailwind v4",
            "summary": "Map primitive hues to semantic surface, ink, border, and state tokens using @theme inline and pure CSS custom properties.",
            "duration": "09:40",
            "durationSeconds": 580,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_ds_2",
            "slug": "optical-typography-and-rhythm",
            "title": "Optical typography scales & spacing rhythm",
            "summary": "Pair geometric display sans with tabular monospace numerals for interfaces that scan effortlessly across viewports.",
            "duration": "11:15",
            "durationSeconds": 675,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      },
      {
        "id": "sec_ds_2",
        "title": "Accessible Primitives",
        "lessons": [
          {
            "id": "lsn_ds_3",
            "slug": "composable-shadcn-variants",
            "title": "Composable Shadcn variants with CVA",
            "summary": "Design minimal, intentional variant APIs for buttons, badges, cards, and interactive disclosure panels.",
            "duration": "13:05",
            "durationSeconds": 785,
            "isFreePreview": false,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_ds_4",
            "slug": "responsive-player-layouts",
            "title": "Responsive multi-pane app layouts",
            "summary": "Adapt dense 3-column desktop workspaces gracefully into touch-friendly mobile drawers without hiding critical actions.",
            "duration": "10:50",
            "durationSeconds": 650,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_03",
    "slug": "practical-ai-engineering",
    "title": "Applied AI Engineering",
    "subtitle": "Streaming workflows, structured outputs, retrieval, and evaluation loops.",
    "description": "Move past brittle prompt demos and build reliable AI product features: typed structured outputs, hybrid retrieval over lesson transcripts, streaming UI states, and automated eval harnesses.",
    "thumbnail": "/images/course-ai-systems.jpg",
    "trailerYoutubeId": "aircAruvnKk",
    "priceCents": 2500,
    "polarProductId": "prod_polar_ai_03",
    "status": "published",
    "level": "Intermediate",
    "category": "AI Engineering",
    "topics": [
      "ai-engineering",
      "web-dev",
      "typescript"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 94,
    "sections": [
      {
        "id": "sec_ai_1",
        "title": "Reliable Generation",
        "lessons": [
          {
            "id": "lsn_ai_1",
            "slug": "eval-loops-before-prompt-tweaks",
            "title": "Evaluation loops before prompt tweaks",
            "summary": "Build a fast, repeatable rubric-based evaluation harness so every prompt or model change is measured against real edge cases.",
            "duration": "12:30",
            "durationSeconds": 750,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_ai_2",
            "slug": "typed-structured-outputs",
            "title": "Typed structured outputs & schema validation",
            "summary": "Guarantee valid JSON responses with Zod schemas, retry strategies, and graceful UI fallbacks.",
            "duration": "14:15",
            "durationSeconds": 855,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      },
      {
        "id": "sec_ai_2",
        "title": "Retrieval & Streaming UX",
        "lessons": [
          {
            "id": "lsn_ai_3",
            "slug": "rag-over-lesson-transcripts",
            "title": "Grounded RAG over lesson transcripts",
            "summary": "Chunk timestamped video transcripts, store vector embeddings in Postgres, and cite exact timestamps in tutor answers.",
            "duration": "17:04",
            "durationSeconds": 1024,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_04",
    "slug": "typescript-type-level-mastery",
    "title": "TypeScript Type-Level Mastery",
    "subtitle": "Generics, discriminated unions, and end-to-end API type safety.",
    "description": "Write TypeScript that catches entire classes of runtime bugs at compile time without unreadable type gymnastics — from strict domain state machines to typed route builders.",
    "thumbnail": "/images/course-typescript.jpg",
    "trailerYoutubeId": "zQnBQ4tB3ZA",
    "priceCents": 2500,
    "polarProductId": "prod_polar_ts_04",
    "status": "published",
    "level": "Advanced",
    "category": "TypeScript & Architecture",
    "topics": [
      "typescript",
      "web-dev",
      "backend"
    ],
    "updatedAt": "Nov 2026",
    "ordersCount": 76,
    "sections": [
      {
        "id": "sec_ts_1",
        "title": "Domain Modeling",
        "lessons": [
          {
            "id": "lsn_ts_1",
            "slug": "illegal-states-unrepresentable",
            "title": "Making illegal states unrepresentable",
            "summary": "Replace tangled boolean flags with exhaustive discriminated unions for billing, media encoding, and async UI flows.",
            "duration": "10:18",
            "durationSeconds": 618,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_ts_2",
            "slug": "inferring-validators-with-zod",
            "title": "Single-source validation & type inference",
            "summary": "Derive Server Action payloads, form types, and API responses from one Zod schema with zero drift.",
            "duration": "13:42",
            "durationSeconds": 822,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      },
      {
        "id": "sec_ts_2",
        "title": "Generic Utilities in Practice",
        "lessons": [
          {
            "id": "lsn_ts_3",
            "slug": "typed-server-action-wrappers",
            "title": "Building typed Server Action wrappers",
            "summary": "Compose auth, Zod input parsing, and structured Result<T, E> returns into reusable action helpers.",
            "duration": "15:10",
            "durationSeconds": 910,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_05",
    "slug": "realtime-distributed-web-apps",
    "title": "Real-Time & Distributed Web Apps",
    "subtitle": "WebSockets, optimistic updates, presence, and conflict-safe state.",
    "description": "Engineer snappy collaborative experiences with optimistic UI mutations, WebSocket reconnection backoff, server-sent events, and idempotent queue workers.",
    "thumbnail": "/images/course-realtime.jpg",
    "trailerYoutubeId": "1BfCnjr_Vjg",
    "priceCents": 2500,
    "polarProductId": "prod_polar_rt_05",
    "status": "published",
    "level": "Advanced",
    "category": "Backend & Realtime",
    "topics": [
      "backend",
      "web-dev",
      "typescript"
    ],
    "updatedAt": "Nov 2026",
    "ordersCount": 63,
    "sections": [
      {
        "id": "sec_rt_1",
        "title": "Transport & Resilience",
        "lessons": [
          {
            "id": "lsn_rt_1",
            "slug": "sse-vs-websockets-vs-polling",
            "title": "Choosing SSE, WebSockets, or smart polling",
            "summary": "Pick the simplest transport that fits your real-time latency budget without over-engineering infrastructure.",
            "duration": "08:55",
            "durationSeconds": 535,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_rt_2",
            "slug": "optimistic-ui-with-rollbacks",
            "title": "Optimistic mutations with clean rollbacks",
            "summary": "Use React 19 useOptimistic for instant toggles, drag-and-drop reorders, and automatic recovery on network failure.",
            "duration": "14:28",
            "durationSeconds": 868,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_06",
    "slug": "testing-ci-production-observability",
    "title": "Testing & Production Observability",
    "subtitle": "Vitest domain suites, Playwright E2E flows, and actionable Sentry alerts.",
    "description": "Ship with confidence by testing the code that actually breaks businesses — billing state machines, authorization boundaries, end-to-end checkout paths, and clean Sentry instrumentation.",
    "thumbnail": "/images/course-testing.jpg",
    "trailerYoutubeId": "u6gSSpfsoOQ",
    "priceCents": 2500,
    "polarProductId": "prod_polar_test_06",
    "status": "published",
    "level": "Intermediate",
    "category": "Testing & Observability",
    "topics": [
      "testing",
      "web-dev",
      "backend"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 51,
    "sections": [
      {
        "id": "sec_qa_1",
        "title": "High-Leverage Testing",
        "lessons": [
          {
            "id": "lsn_qa_1",
            "slug": "testing-entitlement-matrices",
            "title": "Testing billing & access rules with Vitest",
            "summary": "Turn complex access rules and webhook transitions into fast, deterministic unit tests that run in under 200ms.",
            "duration": "11:12",
            "durationSeconds": 672,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_qa_2",
            "slug": "playwright-critical-user-journeys",
            "title": "Playwright E2E tests for core journeys",
            "summary": "Verify free preview playback, paywall gating, admin CRUD, and role enforcement end-to-end without flaky selectors.",
            "duration": "15:30",
            "durationSeconds": 930,
            "isFreePreview": false,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_qa_3",
            "slug": "sentry-nextjs-16-instrumentation",
            "title": "Sentry instrumentation for Next.js 16",
            "summary": "Wire instrumentation.ts, instrumentation-client.ts, and structured webhook error tagging without leaking user PII.",
            "duration": "09:48",
            "durationSeconds": 588,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_07",
    "slug": "product-management-fundamentals",
    "title": "Product Management for Tech Teams",
    "subtitle": "Roadmaps, ruthless prioritization, PRDs, and shipping measurable user outcomes.",
    "description": "Learn how top product managers align engineering, design, and business goals — from writing crisp one-page specs to running high-signal discovery and launch retrospectives.",
    "thumbnail": "/images/course-design-systems.jpg",
    "trailerYoutubeId": "yUOC-Y0f5ZQ",
    "priceCents": 2900,
    "polarProductId": "prod_polar_product-manage_7",
    "status": "published",
    "level": "All Levels",
    "category": "Product Management",
    "topics": [
      "product-mgmt",
      "leadership"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 132,
    "sections": [
      {
        "id": "sec_crs_07_1",
        "title": "Core Curriculum",
        "lessons": [
          {
            "id": "lsn_crs_07_1",
            "slug": "writing-high-signal-prds",
            "title": "Writing concise one-page product specs",
            "summary": "Replace bloated 20-page docs with clear problem statements, non-goals, and acceptance criteria engineers love.",
            "duration": "09:42",
            "durationSeconds": 582,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_crs_07_2",
            "slug": "prioritization-beyond-rice",
            "title": "Prioritization frameworks that work in real sprints",
            "summary": "Balance customer requests, technical debt, and strategic bets without getting trapped in spreadsheet theater.",
            "duration": "13:15",
            "durationSeconds": 795,
            "isFreePreview": false,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_crs_07_3",
            "slug": "shipping-and-measuring-outcomes",
            "title": "Launch checklists & post-release outcome reviews",
            "summary": "Define leading adoption metrics before launch day and decide objectively when to iterate or cut scope.",
            "duration": "11:20",
            "durationSeconds": 680,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_08",
    "slug": "saas-pricing-monetization-strategy",
    "title": "SaaS Pricing & Monetization Strategy",
    "subtitle": "Packaging tiers, value metrics, annual vs. lifetime offers, and churn reduction.",
    "description": "Design pricing pages and billing tiers that convert without dark patterns. Model single-purchase, subscription, and lifetime plans using real unit economics.",
    "thumbnail": "/images/course-fullstack.jpg",
    "trailerYoutubeId": "yUOC-Y0f5ZQ",
    "priceCents": 3500,
    "polarProductId": "prod_polar_saas-pricing-m_8",
    "status": "published",
    "level": "Intermediate",
    "category": "Product Management",
    "topics": [
      "product-mgmt",
      "data-analytics"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 84,
    "sections": [
      {
        "id": "sec_crs_08_1",
        "title": "Core Curriculum",
        "lessons": [
          {
            "id": "lsn_crs_08_1",
            "slug": "choosing-your-value-metric",
            "title": "Choosing a pricing metric customers understand",
            "summary": "Compare flat-rate, seat-based, usage-based, and hybrid pricing models with real SaaS case studies.",
            "duration": "10:30",
            "durationSeconds": 630,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_crs_08_2",
            "slug": "designing-high-converting-pricing-pages",
            "title": "Structuring 3-tier pricing pages without cognitive overload",
            "summary": "Anchor your flagship tier cleanly, use progressive disclosure for feature lists, and remove friction at checkout.",
            "duration": "12:05",
            "durationSeconds": 725,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_09",
    "slug": "product-discovery-user-research",
    "title": "Product Discovery & Customer Interviews",
    "subtitle": "Validate ideas before writing code with structured user interviews and prototypes.",
    "description": "Stop building features nobody adopts. Run unbiased customer interviews, synthesize patterns fast, and test low-cost prototypes in days instead of quarters.",
    "thumbnail": "/images/course-ai-systems.jpg",
    "trailerYoutubeId": "yUOC-Y0f5ZQ",
    "priceCents": 1900,
    "polarProductId": "prod_polar_product-discov_9",
    "status": "published",
    "level": "Beginner",
    "category": "Product Management",
    "topics": [
      "product-mgmt",
      "ui-design"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 68,
    "sections": [
      {
        "id": "sec_crs_09_1",
        "title": "Core Curriculum",
        "lessons": [
          {
            "id": "lsn_crs_09_1",
            "slug": "asking-unbiased-interview-questions",
            "title": "Asking questions that uncover real behavior",
            "summary": "Avoid leading hypotheticals and extract concrete stories about past workflows and willingness to pay.",
            "duration": "08:50",
            "durationSeconds": 530,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_crs_09_2",
            "slug": "synthesizing-research-into-roadmap",
            "title": "Turning interview notes into clear product bets",
            "summary": "Map recurring friction points into an opportunity solution tree the whole team can rally behind.",
            "duration": "11:40",
            "durationSeconds": 700,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_10",
    "slug": "figma-to-production-ui",
    "title": "Figma to Production Interface Craft",
    "subtitle": "Auto-layout grids, optical alignment, design handoff, and pixel-true React code.",
    "description": "Bridge the gap between visual design and frontend implementation. Translate Figma components, spacing rhythms, and color systems cleanly into production React & Tailwind.",
    "thumbnail": "/images/course-design-systems.jpg",
    "trailerYoutubeId": "HZuk6Wkx_Eg",
    "priceCents": 2900,
    "polarProductId": "prod_polar_figma-to-produ_10",
    "status": "published",
    "level": "All Levels",
    "category": "UI & Design",
    "topics": [
      "ui-design",
      "web-dev"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 119,
    "sections": [
      {
        "id": "sec_crs_10_1",
        "title": "Core Curriculum",
        "lessons": [
          {
            "id": "lsn_crs_10_1",
            "slug": "auto-layout-to-flexbox-grid",
            "title": "Mapping Figma Auto Layout cleanly to CSS Grid & Flex",
            "summary": "Structure Figma frames so spacing tokens, constraints, and responsive breakpoints map 1:1 to code.",
            "duration": "10:12",
            "durationSeconds": 612,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_crs_10_2",
            "slug": "optical-balance-and-micro-states",
            "title": "Optical alignment, hover states & empty states",
            "summary": "Master the small craft details — icon alignment, focus rings, skeletons, and loading states — that separate senior UI work.",
            "duration": "14:05",
            "durationSeconds": 845,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_11",
    "slug": "interaction-motion-design-web",
    "title": "Interaction & Motion Design for the Web",
    "subtitle": "Spring physics, CSS transitions, scroll choreography, and reduced-motion accessibility.",
    "description": "Use purposeful motion to clarify spatial continuity, state transitions, and direct manipulation without hurting frame rates or overwhelming users.",
    "thumbnail": "/images/course-realtime.jpg",
    "trailerYoutubeId": "mr15Xzb1Ook",
    "priceCents": 2500,
    "polarProductId": "prod_polar_interaction-mo_11",
    "status": "published",
    "level": "Intermediate",
    "category": "UI & Design",
    "topics": [
      "ui-design",
      "web-dev"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 73,
    "sections": [
      {
        "id": "sec_crs_11_1",
        "title": "Core Curriculum",
        "lessons": [
          {
            "id": "lsn_crs_11_1",
            "slug": "easing-curves-and-timing-budgets",
            "title": "Easing curves, duration budgets & GPU-safe properties",
            "summary": "Choose natural exponential ease-out curves and animate transform/opacity cleanly at 60–120fps.",
            "duration": "09:28",
            "durationSeconds": 568,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_crs_11_2",
            "slug": "accessible-reduced-motion-patterns",
            "title": "Designing respectful reduced-motion fallbacks",
            "summary": "Honor prefers-reduced-motion across accordions, modals, and hero animations without losing state clarity.",
            "duration": "10:45",
            "durationSeconds": 645,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_12",
    "slug": "react-native-expo-ship",
    "title": "React Native & Expo: Ship to Both Stores",
    "subtitle": "Expo Router navigation, native gestures, push notifications, and EAS builds.",
    "description": "Build smooth, native-feeling iOS and Android applications using TypeScript, Expo Router, Reanimated gestures, offline caching, and automated App Store & Play Store releases.",
    "thumbnail": "/images/course-realtime.jpg",
    "trailerYoutubeId": "0-S5a0eXPoc",
    "priceCents": 3900,
    "polarProductId": "prod_polar_react-native-e_12",
    "status": "published",
    "level": "Intermediate",
    "category": "Mobile Development",
    "topics": [
      "mobile-dev",
      "web-dev",
      "typescript"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 105,
    "sections": [
      {
        "id": "sec_crs_12_1",
        "title": "Core Curriculum",
        "lessons": [
          {
            "id": "lsn_crs_12_1",
            "slug": "expo-router-file-based-navigation",
            "title": "File-based native navigation with Expo Router",
            "summary": "Set up tab bars, modal sheets, deep links, and typed route parameters shared across iOS and Android.",
            "duration": "12:40",
            "durationSeconds": 760,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_crs_12_2",
            "slug": "reanimated-60fps-gestures",
            "title": "UI-thread animations & swipe gestures with Reanimated",
            "summary": "Keep bottom sheets, pull-to-refresh, and card transitions silky smooth on mid-range devices.",
            "duration": "15:18",
            "durationSeconds": 918,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_13",
    "slug": "modern-react-performance-internals",
    "title": "React 19 Performance & Rendering Internals",
    "subtitle": "React Compiler, Server Components, transitions, and profiling real bottlenecks.",
    "description": "Understand how React 19 schedules renders, streams Suspense boundaries, and optimizes components automatically — and diagnose real INP/LCP slowdowns with DevTools.",
    "thumbnail": "/images/course-typescript.jpg",
    "trailerYoutubeId": "Tn6-PIqc4UM",
    "priceCents": 3500,
    "polarProductId": "prod_polar_modern-react-p_13",
    "status": "published",
    "level": "Advanced",
    "category": "Web Development",
    "topics": [
      "web-dev",
      "typescript"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 91,
    "sections": [
      {
        "id": "sec_crs_13_1",
        "title": "Core Curriculum",
        "lessons": [
          {
            "id": "lsn_crs_13_1",
            "slug": "profiling-wasted-renders",
            "title": "Profiling real bottlenecks in React DevTools",
            "summary": "Measure commit flamegraphs, isolate expensive subtrees, and fix layout thrashing before touching memoization.",
            "duration": "11:55",
            "durationSeconds": 715,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_crs_13_2",
            "slug": "concurrent-transitions-and-suspense",
            "title": "Keep inputs responsive with useTransition & Suspense",
            "summary": "Prevent heavy filter and search lists from blocking typing while keeping visual feedback instantaneous.",
            "duration": "13:50",
            "durationSeconds": 830,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_14",
    "slug": "modern-css-layout-mastery",
    "title": "Modern CSS Grid, Container Queries & Subgrid",
    "subtitle": "Responsive layouts that adapt to components instead of brittle viewport hacks.",
    "description": "Master modern CSS architecture: intrinsic sizing, Subgrid alignment, Container Queries, :has() selectors, and fluid typography scales that work cleanly across every screen.",
    "thumbnail": "/images/course-design-systems.jpg",
    "trailerYoutubeId": "mr15Xzb1Ook",
    "priceCents": 1900,
    "polarProductId": "prod_polar_modern-css-lay_14",
    "status": "published",
    "level": "Beginner",
    "category": "Web Development",
    "topics": [
      "web-dev",
      "ui-design"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 127,
    "sections": [
      {
        "id": "sec_crs_14_1",
        "title": "Core Curriculum",
        "lessons": [
          {
            "id": "lsn_crs_14_1",
            "slug": "intrinsic-grid-and-subgrid",
            "title": "Aligning complex cards effortlessly with Subgrid",
            "summary": "Keep titles, descriptions, and card footers perfectly aligned across multi-column rows without fixed heights.",
            "duration": "09:15",
            "durationSeconds": 555,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_crs_14_2",
            "slug": "container-queries-in-practice",
            "title": "Component-driven responsiveness with Container Queries",
            "summary": "Build reusable cards and sidebars that adapt cleanly to their parent slot regardless of screen width.",
            "duration": "10:40",
            "durationSeconds": 640,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_15",
    "slug": "system-design-high-scale-web",
    "title": "Practical System Design for Web Engineers",
    "subtitle": "Caching tiers, rate limiting, queues, idempotency, and graceful degradation.",
    "description": "Move beyond whiteboard buzzwords and design reliable web architectures that survive traffic spikes, third-party outages, and multi-region latency.",
    "thumbnail": "/images/course-fullstack.jpg",
    "trailerYoutubeId": "F2FmIPmTY_0",
    "priceCents": 4500,
    "polarProductId": "prod_polar_system-design-_15",
    "status": "published",
    "level": "Advanced",
    "category": "Backend & Systems",
    "topics": [
      "backend",
      "cloud-devops",
      "leadership"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 141,
    "sections": [
      {
        "id": "sec_crs_15_1",
        "title": "Core Curriculum",
        "lessons": [
          {
            "id": "lsn_crs_15_1",
            "slug": "caching-layers-and-invalidation",
            "title": "Multi-layer caching & safe invalidation strategies",
            "summary": "Design CDN, application, and database caching without serving stale user-private data.",
            "duration": "14:22",
            "durationSeconds": 862,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_crs_15_2",
            "slug": "queues-backpressure-and-retries",
            "title": "Background jobs, idempotency keys & dead-letter queues",
            "summary": "Handle webhook bursts and slow external APIs gracefully with exponential backoff and retry isolation.",
            "duration": "16:10",
            "durationSeconds": 970,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_16",
    "slug": "docker-kubernetes-production-deployments",
    "title": "Docker, Containers & Cloud Deployments",
    "subtitle": "Multi-stage Dockerfiles, health checks, zero-downtime rollouts, and CI pipelines.",
    "description": "Package Node.js and full-stack apps into lean, secure container images and deploy them reliably across cloud providers with automated health probes and rollback safety.",
    "thumbnail": "/images/course-testing.jpg",
    "trailerYoutubeId": "Gjnup-PuquQ",
    "priceCents": 2900,
    "polarProductId": "prod_polar_docker-kuberne_16",
    "status": "published",
    "level": "Intermediate",
    "category": "Cloud & DevOps",
    "topics": [
      "cloud-devops",
      "backend"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 88,
    "sections": [
      {
        "id": "sec_crs_16_1",
        "title": "Core Curriculum",
        "lessons": [
          {
            "id": "lsn_crs_16_1",
            "slug": "lean-multistage-dockerfiles",
            "title": "Building lean, secure multi-stage Node.js images",
            "summary": "Cut image sizes by 80%, run as non-root users, and cache dependency layers for fast CI builds.",
            "duration": "11:05",
            "durationSeconds": 665,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_crs_16_2",
            "slug": "zero-downtime-kubernetes-rollouts",
            "title": "Readiness probes & zero-downtime rolling updates",
            "summary": "Drain in-flight HTTP requests gracefully and automatically halt bad deployments before users notice.",
            "duration": "14:48",
            "durationSeconds": 888,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_17",
    "slug": "postgres-query-tuning-indexing",
    "title": "PostgreSQL Indexing & Query Performance",
    "subtitle": "EXPLAIN ANALYZE, composite B-Tree indexes, connection pooling, and lock-free migrations.",
    "description": "Turn slow, expensive database queries into sub-10ms reads. Master Postgres execution plans, partial indexes, PgBouncer pooling, and zero-lock schema updates.",
    "thumbnail": "/images/course-fullstack.jpg",
    "trailerYoutubeId": "qw--VYLpxG4",
    "priceCents": 3500,
    "polarProductId": "prod_polar_postgres-query_17",
    "status": "published",
    "level": "Advanced",
    "category": "Backend & Systems",
    "topics": [
      "backend",
      "data-analytics",
      "cloud-devops"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 97,
    "sections": [
      {
        "id": "sec_crs_17_1",
        "title": "Core Curriculum",
        "lessons": [
          {
            "id": "lsn_crs_17_1",
            "slug": "reading-explain-analyze",
            "title": "Reading EXPLAIN ANALYZE like a database engineer",
            "summary": "Spot sequential scans, nested loop blowups, and high buffer reads in seconds.",
            "duration": "13:12",
            "durationSeconds": 792,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_crs_17_2",
            "slug": "composite-and-partial-indexes",
            "title": "Designing composite & partial indexes for real workloads",
            "summary": "Order multi-column index keys accurately and keep write overhead low on high-churn tables.",
            "duration": "15:04",
            "durationSeconds": 904,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_18",
    "slug": "sql-analytics-product-metrics",
    "title": "SQL Analytics & Product Metrics",
    "subtitle": "Window functions, retention cohorts, conversion funnels, and clean executive dashboards.",
    "description": "Answer hard product questions directly from your database. Write crisp SQL for activation funnels, 30-day retention cohorts, MRR expansion, and course drop-off analysis.",
    "thumbnail": "/images/course-ai-systems.jpg",
    "trailerYoutubeId": "HXV3zeQKqGY",
    "priceCents": 2500,
    "polarProductId": "prod_polar_sql-analytics-_18",
    "status": "published",
    "level": "Beginner",
    "category": "Data & Analytics",
    "topics": [
      "data-analytics",
      "product-mgmt",
      "backend"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 114,
    "sections": [
      {
        "id": "sec_crs_18_1",
        "title": "Core Curriculum",
        "lessons": [
          {
            "id": "lsn_crs_18_1",
            "slug": "ctes-and-window-functions",
            "title": "Mastering CTEs and SQL window functions",
            "summary": "Compute running totals, user session rankings, and period-over-period growth cleanly in one query.",
            "duration": "11:30",
            "durationSeconds": 690,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_crs_18_2",
            "slug": "building-retention-cohorts-in-sql",
            "title": "Building weekly retention & drop-off cohorts",
            "summary": "Measure exactly where students or SaaS users drop off so product improvements target real bottlenecks.",
            "duration": "14:15",
            "durationSeconds": 855,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_19",
    "slug": "python-data-pipelines-automation",
    "title": "Python Automation & Data Pipelines",
    "subtitle": "Typed Python, async API ingestion, data cleaning, and scheduled ETL jobs.",
    "description": "Automate repetitive reporting, ingest messy APIs cleanly with Pydantic validation, and ship reliable scheduled data workflows in modern Python.",
    "thumbnail": "/images/course-ai-systems.jpg",
    "trailerYoutubeId": "x7X9w_GIm1s",
    "priceCents": 2900,
    "polarProductId": "prod_polar_python-data-pi_19",
    "status": "published",
    "level": "Intermediate",
    "category": "Data & Analytics",
    "topics": [
      "data-analytics",
      "ai-engineering",
      "backend"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 82,
    "sections": [
      {
        "id": "sec_crs_19_1",
        "title": "Core Curriculum",
        "lessons": [
          {
            "id": "lsn_crs_19_1",
            "slug": "modern-python-project-tooling",
            "title": "Fast, typed Python workflows with uv & Pydantic",
            "summary": "Set up reproducible environments, strict schema validation, and fast async HTTP clients.",
            "duration": "10:15",
            "durationSeconds": 615,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_crs_19_2",
            "slug": "idempotent-etl-schedules",
            "title": "Writing idempotent batch ingestion pipelines",
            "summary": "Handle partial API failures, pagination checkpoints, and safe upserts into Postgres.",
            "duration": "13:45",
            "durationSeconds": 825,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_20",
    "slug": "web-application-security-owasp",
    "title": "Web Security, Auth & OWASP Defenses",
    "subtitle": "Session security, CSRF, XSS sanitization, IDOR prevention, and secret hygiene.",
    "description": "Audit your web apps like a security engineer. Prevent authorization bypasses, signing oracles, webhook spoofing, and injection attacks with practical code-level patterns.",
    "thumbnail": "/images/course-testing.jpg",
    "trailerYoutubeId": "inWWhr5tnEA",
    "priceCents": 3500,
    "polarProductId": "prod_polar_web-applicatio_20",
    "status": "published",
    "level": "Intermediate",
    "category": "Security & Testing",
    "topics": [
      "security",
      "backend",
      "web-dev"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 99,
    "sections": [
      {
        "id": "sec_crs_20_1",
        "title": "Core Curriculum",
        "lessons": [
          {
            "id": "lsn_crs_20_1",
            "slug": "preventing-idor-and-broken-access",
            "title": "Eliminating IDOR & broken server authorization",
            "summary": "Enforce ownership checks at the data boundary so client-supplied IDs can never leak private records.",
            "duration": "12:08",
            "durationSeconds": 728,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_crs_20_2",
            "slug": "securing-webhooks-and-signed-urls",
            "title": "HMAC webhook verification & safe URL signing",
            "summary": "Protect billing callbacks and private media links against replay attacks and prefix bypasses.",
            "duration": "13:34",
            "durationSeconds": 814,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  },
  {
    "id": "crs_21",
    "slug": "staff-engineering-technical-leadership",
    "title": "Staff Engineering & Technical Leadership",
    "subtitle": "RFCs, architectural trade-offs, mentoring senior devs, and cross-team alignment.",
    "description": "Step into technical leadership without losing your engineering edge. Drive clear architecture decisions, write persuasive RFCs, and raise quality bars across teams.",
    "thumbnail": "/images/course-typescript.jpg",
    "trailerYoutubeId": "F2FmIPmTY_0",
    "priceCents": 3900,
    "polarProductId": "prod_polar_staff-engineer_21",
    "status": "published",
    "level": "Advanced",
    "category": "Tech Leadership",
    "topics": [
      "leadership",
      "product-mgmt",
      "backend"
    ],
    "updatedAt": "Dec 2026",
    "ordersCount": 79,
    "sections": [
      {
        "id": "sec_crs_21_1",
        "title": "Core Curriculum",
        "lessons": [
          {
            "id": "lsn_crs_21_1",
            "slug": "writing-rfcs-that-drive-alignment",
            "title": "Writing architecture RFCs that get real decisions",
            "summary": "Frame options, explicit trade-offs, and reversible vs. one-way door risks so teams align fast.",
            "duration": "11:25",
            "durationSeconds": 685,
            "isFreePreview": true,
            "videoStatus": "ready"
          },
          {
            "id": "lsn_crs_21_2",
            "slug": "raising-code-review-and-quality-bars",
            "title": "High-leverage code reviews & engineering standards",
            "summary": "Focus review feedback on boundaries, failure modes, and maintainability instead of style nitpicks.",
            "duration": "12:50",
            "durationSeconds": 770,
            "isFreePreview": false,
            "videoStatus": "ready"
          }
        ]
      }
    ]
  }
];

export function getAllLessonsForCourse<
  TCourse extends {
    sections: { title: string; lessons: PublicLessonSummary[] }[];
  },
>(
  course: TCourse
): (TCourse["sections"][number]["lessons"][number] & {
  sectionTitle: string;
  globalIndex: number;
})[] {
  type TLesson = TCourse["sections"][number]["lessons"][number];
  const flat: (TLesson & { sectionTitle: string; globalIndex: number })[] = [];
  let idx = 1;
  for (const section of course.sections) {
    for (const lesson of section.lessons) {
      flat.push({
        ...(lesson as TLesson),
        sectionTitle: section.title,
        globalIndex: idx++,
      });
    }
  }
  return flat;
}

export function getCourseDurationLabel(course: {
  sections: { lessons: { durationSeconds: number }[] }[];
}): string {
  const totalSec = course.sections
    .flatMap((s) => s.lessons)
    .reduce((acc, l) => acc + l.durationSeconds, 0);
  const mins = Math.round(totalSec / 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function getPublicCourseBySlug(slug: string): PublicCourse | undefined {
  return PUBLIC_COURSES.find((c) => c.slug === slug);
}

export function getPublicCourseById(id: string): PublicCourse | undefined {
  return PUBLIC_COURSES.find((c) => c.id === id);
}

export function canAccessLessonMock(
  mode: DemoAccessMode,
  courseSlug: string,
  lesson: Pick<PublicLessonSummary, "isFreePreview">,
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
