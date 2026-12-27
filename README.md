# Meridian — Solo-Creator Course Platform

A full-stack, production-ready course platform built for solo creators and technical educators. Sell individual courses, monthly all-access memberships, or lifetime access with webhook-verified billing, adaptive signed HLS video streaming, a full drag-and-drop Admin Studio, and real-time student progress tracking.

---

## Key Features

### Storefront & Discovery
- **High-Contrast Editorial UI:** Built with Tailwind CSS v4, Radix/Shadcn primitives, and full Light/Dark theme support (`next-themes`).
- **Cached Public Catalog:** Uses Next.js 16.5 Cache Components (`"use cache"`, `cacheLife`, `cacheTag`) with instant on-demand revalidation whenever courses are created, edited, or published.
- **Technical SEO:** Dynamic `generateMetadata`, Open Graph images (`app/courses/[slug]/opengraph-image.tsx`), dynamic `sitemap.xml`, `robots.txt`, and `Course` + `Offer` JSON-LD structured data.
- **Free Preview Lessons:** Visitors can browse courses and watch free preview lessons without creating an account.

### Adaptive Signed Video & Private Resources
- **Official ImageKit Video Player (`@imagekit/video-player`):** Adaptive Bitrate Streaming (HLS `360p–1080p`), seek preview thumbnails, playback speed controls (`0.5x`–`2x`), WCAG 2.1 AA accessibility, and right-click protection on paid lessons.
- **Per-Request Server Signing (`signerFn`):** Private lesson videos, HLS manifests, and seek thumbnail tracks live under `/private/videos/{courseId}/{lessonId}/*` and are signed dynamically via `POST /api/media/sign-video` with strict path-prefix and traversal protection (preventing signing-oracle abuse).
- **Protected Attachments:** Private downloadable files (PDFs, ZIPs, source archives) stream through entitlement-checked, short-lived signed URLs (`GET /api/media/download/[resourceId]`).
- **Clean Lifecycle Management:** Videos automatically pause when tabs hide and unload completely on route exit so audio never lingers in the background.

### Authentication & Role-Based Access
- **Neon Auth (Managed Better Auth):** Email/password and Google OAuth powered by `@neon/auth`, proxied through `/api/auth/[...path]` and guarded by Next.js 16 `proxy.ts`.
- **Server-Enforced Roles:** Admin privileges are assigned strictly via verified `ADMIN_EMAIL` / `ADMIN_USER_ID` or the CLI `db:seed-admin` script — never via public UI — and verified server-side on every admin page and API route.
- **Self-Serve Account Management:** Profile updates, password changes, Polar Customer Portal access, and confirmed account deletion (which cancels active monthly subscriptions before removing identity and anonymizing order records).

### Monetization & Billing Integrity (Polar)
- **Three-Tier Monetization:** Single Course (one-time), Monthly All-Access (recurring), and Lifetime All-Access (one-time).
- **Webhooks as Sole Source of Truth:** `POST /api/webhooks/polar` verifies Standard Webhooks signatures, deduplicates deliveries in `webhook_events`, and handles `order.paid`, `order.refunded` (full vs. partial refund rules), and full `subscription.*` lifecycles.
- **Automatic Monthly → Lifetime Upgrade:** Purchasing Lifetime while holding an active Monthly subscription automatically revokes the Monthly subscription via the Polar API so students are never double-billed.
- **Duplicate Purchase Protection:** Ownership-aware UI CTAs paired with server-side `409 Conflict` guards in `POST /api/polar/checkout`.
- **Post-Checkout Polling:** `/checkout/success` polls `GET /api/entitlements/status` until the verified webhook unlocks access.

### Admin Studio (`/admin`)
- **Course & Curriculum CMS:** Create, edit, publish, draft, and archive courses (hard-delete is automatically blocked if orders exist).
- **Drag-and-Drop Reordering:** Sortable sections and lessons powered by `@dnd-kit` with atomic Postgres updates.
- **Direct Browser Uploads:** Uploads cover thumbnails, trailers, private lesson videos (up to 2 GB), and attachments directly to ImageKit with live progress and cancel support.
- **Markdown Notes Editor:** Write & live-preview sanitized GitHub Flavored Markdown (`react-markdown` + `remark-gfm` + `rehype-sanitize`).
- **Polar Price Sync:** One-click price sync from Polar products into Postgres.
- **Users & Entitlements Directory:** Searchable student directory with tier filters, progress counts, and Polar customer links.

---

## Architecture

```mermaid
flowchart TB
    Browser["Browser (Visitor / Student / Admin)"]
    Proxy["Next.js 16 proxy.ts (Auth Middleware)"]
    App["Next.js 16.5 App Router (RSC, Route Handlers, Cache Components)"]
    NeonDB["Neon Postgres (Drizzle ORM — public schema)"]
    NeonAuth["Neon Auth (Managed Better Auth — neon_auth schema)"]
    Polar["Polar (Checkout, Subscriptions, Customer Portal, Webhooks)"]
    ImageKit["ImageKit (Private Videos/Files, ABS HLS, Direct Uploads)"]
    Sentry["Sentry (Server, Edge & Client Observability)"]

    Browser --> Proxy --> App
    Browser -- "Direct upload (signed auth params)" --> ImageKit
    Browser -- "ABS HLS stream (signed via signerFn)" --> ImageKit
    Browser -- "Checkout & Customer Portal" --> Polar

    App -- "Drizzle queries & batches" --> NeonDB
    App -- "Auth proxy & session verification" --> NeonAuth
    App -- "Checkout, portal, sub revocation, price sync" --> Polar
    Polar -- "Verified Standard Webhooks" --> App
    App -- "Upload auth & short-lived signed URLs" --> ImageKit
    ImageKit -- "Verified encoding webhooks" --> App
    App -. "Errors & traces" .-> Sentry
    Browser -. "Errors & replays" .-> Sentry
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | Next.js `16.5.3` (App Router, Turbopack, Cache Components, Partial Prefetching), React `19.3.1`, TypeScript `5` |
| **Styling & UI** | Tailwind CSS `4.3`, Lucide Icons, `next-themes`, `@tailwindcss/typography`, `@dnd-kit` |
| **Database & ORM** | Neon Postgres (`@neondatabase/serverless`), Drizzle ORM (`0.45`) & `drizzle-kit` |
| **Authentication** | Neon Auth (`@neon/auth`) — Email/Password & Google OAuth |
| **Payments** | Polar (`@polar-sh/sdk`) — Checkout, Subscriptions, Customer Portal, Standard Webhooks |
| **Video & Media** | ImageKit (`@imagekit/nodejs`, `@imagekit/video-player@1.0.0-beta.9`) — Direct Uploads, Private Files, ABS HLS |
| **Observability** | Sentry (`@sentry/nextjs`) — Server, Edge, Client & Webhook Monitoring |
| **Testing** | Vitest (`3.2`) for unit/integration tests, Playwright (`1.66`) for E2E tests |

---

## Project Structure

```text
├── app/
│   ├── (public)          # /, /courses, /courses/[slug], /courses/[slug]/lessons/[lessonSlug]
│   ├── (auth)            # /sign-in, /sign-up, /forgot-password, /reset-password
│   ├── (student)         # /dashboard, /account, /checkout/success
│   ├── admin/            # /admin, /admin/courses, /admin/courses/[courseId], /admin/users
│   ├── api/              # Auth proxy, Polar checkout/portal/webhooks, ImageKit auth/signing/webhooks,
│   │                     # progress tracking, admin CRUD, account deletion
│   ├── robots.ts         # Search engine crawl rules
│   └── sitemap.ts        # Dynamic sitemap for published courses
├── components/
│   ├── admin/            # Admin shell, course editor, ImageKit uploader, sortable curriculum tree
│   ├── auth/             # Auth page shell & visuals
│   ├── marketing/        # Landing page sections (hero, catalog, pricing, FAQ, testimonials)
│   ├── platform/         # ImageKitVideoPlayer, LessonPlayerShell, CourseSalesClient, DashboardClient
│   └── ui/               # Reusable UI primitives, Markdown renderer, avatar/user menu
├── config/
│   └── site.ts           # Centralized brand copy, instructor profile, pricing tiers & FAQ
├── db/
│   ├── index.ts          # Lazy Neon HTTP + Drizzle client
│   ├── schema.ts         # Relational schema (user_profiles, courses, sections, lessons, resources,
│   │                     # entitlements, lesson_progress, webhook_events)
│   ├── migrations/       # Drizzle SQL migrations
│   └── seed-admin.ts     # CLI admin promotion script
├── lib/                  # Auth server/client, entitlements engine, Polar client & webhook processor,
│                         # ImageKit signing/policy helpers, cache invalidation, rate limiter
├── tests/
│   ├── unit/             # Vitest tests (entitlements matrix, Polar webhooks, ImageKit security)
│   └── e2e/              # Playwright E2E specs (storefront, auth guards, webhooks & media security)
├── proxy.ts              # Next.js 16 request proxy (Neon Auth middleware)
├── instrumentation.ts    # Sentry server/edge instrumentation
└── instrumentation-client.ts # Sentry client instrumentation
```

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js 20+** and **npm**
- Accounts & credentials for **Neon** (Postgres + Better Auth), **ImageKit**, and **Polar** (Sandbox recommended for development). Sentry is optional locally.

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/Milesnation/course-platform.git
cd course-platform
npm install
```

### 2. Configure Environment Variables

Copy the template and fill in your credentials:

```bash
cp .env.example .env
```

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Yes | Base URL of the app (`http://localhost:3000` locally, `https://your-domain.com` in prod) |
| `DATABASE_URL` | Yes | Neon Postgres pooled connection string |
| `NEON_AUTH_BASE_URL` | Yes | Branch Managed Better Auth URL from Neon Console |
| `NEON_AUTH_COOKIE_SECRET` | Yes | 32+ character cookie signing secret (`openssl rand -base64 32`) |
| `ADMIN_EMAIL` | Yes | Verified email address promoted to instructor/admin role |
| `POLAR_ACCESS_TOKEN` | Billing | Polar API access token (Sandbox or Production) |
| `POLAR_WEBHOOK_SECRET` | Billing | Standard Webhooks signing secret from Polar Dashboard |
| `POLAR_ENVIRONMENT` | Billing | `sandbox` or `production` |
| `POLAR_ORGANIZATION_SLUG` | Billing | Your Polar organization slug |
| `POLAR_MONTHLY_PRODUCT_ID` | Billing | Polar Product ID for Monthly All-Access |
| `POLAR_LIFETIME_PRODUCT_ID` | Billing | Polar Product ID for Lifetime All-Access |
| `NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY` | Media | ImageKit public key for direct browser uploads |
| `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT` | Media | ImageKit URL endpoint (`https://ik.imagekit.io/<your_id>`) |
| `IMAGEKIT_PRIVATE_KEY` | Media | ImageKit private key for upload auth & signed URLs |
| `IMAGEKIT_WEBHOOK_SECRET` | Media | ImageKit webhook signing secret for encoding callbacks |
| `NEXT_PUBLIC_SENTRY_DSN` / `SENTRY_DSN` | Optional | Sentry DSNs for client and server error tracking |
| `SENTRY_ORG` / `SENTRY_PROJECT` / `SENTRY_AUTH_TOKEN` | Optional | Sentry source map upload configuration during CI/Vercel builds |

### 3. Push Database Schema

```bash
npm run db:migrate
# or during rapid local prototyping:
npm run db:push
```

### 4. Promote Your Admin Account

Sign up once in the app using your `ADMIN_EMAIL`, then promote your account (or verify your email so automatic promotion applies):

```bash
npm run db:seed-admin
```

### 5. Run the Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to browse the storefront and [http://localhost:3000/admin](http://localhost:3000/admin) to create and publish courses.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js 16.5 dev server with Turbopack |
| `npm run build` | Compile, type-check, and build production bundle |
| `npm run start` | Serve the production build locally |
| `npm run lint` | Run ESLint across the workspace |
| `npm run test` | Run Vitest unit & integration test suite |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:e2e` | Run Playwright end-to-end tests against a production build |
| `npm run db:generate` | Generate Drizzle SQL migrations from `db/schema.ts` |
| `npm run db:migrate` | Apply pending Drizzle migrations to Neon Postgres |
| `npm run db:push` | Push Drizzle schema directly to Neon Postgres |
| `npm run db:studio` | Launch Drizzle Studio visual DB browser |
| `npm run db:seed-admin` | Promote your configured admin account in Postgres |

---

## Testing & Quality Assurance

Run the full validation pipeline before deploying:

```bash
npm run lint
npm run test
npm run build
npm run test:e2e
```

- **Unit & Integration Tests (`tests/unit/`):** Covers the full entitlement evaluation matrix, Polar webhook idempotency / refund / upgrade revocation logic, ImageKit signing-oracle path-traversal defenses, HLS query signing, and rate limiting.
- **Playwright E2E Tests (`tests/e2e/`):** Verifies storefront rendering, SEO metadata (`robots.txt`, `sitemap.xml`, `noindex` tags, `Course` JSON-LD), auth route & API guards, hardened security headers, forged webhook rejection (`403`), and media signing validation.

*(Tip: If port `3000` is already occupied by a dev server, run Playwright on a fresh port with `PLAYWRIGHT_BASE_URL=http://localhost:3105 npm run test:e2e`.)*

---

## Deploying to Vercel

1. **Import the GitHub repository** in Vercel and configure all required environment variables from [.env.example](.env.example).
   - Set `NEXT_PUBLIC_APP_URL` to your exact production URL (e.g. `https://your-app.vercel.app`, no trailing slash).
   - Ensure `NEON_AUTH_COOKIE_SECRET` is explicitly set (the Neon Vercel integration does not auto-inject it).
2. **Register your Trusted Domain in Neon Console:**
   - Go to **Neon Console → Your Project → `production` branch → Better Auth → Domains**.
   - Add your exact Vercel origin (`https://your-app.vercel.app`, no trailing slash) so sign-in requests are not rejected with `HTTP 403`.
3. **Configure Production Webhooks:**
   - **Polar:** Point webhook endpoint to `https://your-app.vercel.app/api/webhooks/polar` and save the secret as `POLAR_WEBHOOK_SECRET`.
   - **ImageKit:** Point webhook endpoint to `https://your-app.vercel.app/api/webhooks/imagekit` and save the secret as `IMAGEKIT_WEBHOOK_SECRET`.
4. **Configure Auth Email & OAuth (Production):**
   - In Neon Console → **Better Auth**, connect **Resend SMTP** (verified SPF/DKIM domain) for production password-reset emails and add your production Google OAuth credentials.

---

## Security & Billing Safeguards

- **No client-side secrets:** All sensitive keys (`DATABASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`, `IMAGEKIT_PRIVATE_KEY`, `SENTRY_AUTH_TOKEN`) remain strictly server-only.
- **Signing-oracle prevention:** `POST /api/media/sign-video` strictly validates that any requested URL matches the target lesson's `videoPath` on your configured ImageKit endpoint and blocks `..`, `%2e%2e`, backslashes, and foreign hosts.
- **Hardened HTTP headers:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, and `Permissions-Policy` are applied globally in `next.config.ts`.
- **Sanitized Markdown:** Lesson notes are sanitized via `rehype-sanitize` to prevent XSS.
- **Purchase preservation:** `entitlements.courseId` enforces `ON DELETE RESTRICT` so courses with orders cannot be accidentally hard-deleted (archive or unpublish instead, while buyers retain dashboard access).
