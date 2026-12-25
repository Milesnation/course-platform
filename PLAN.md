# Course Platform — V1 Implementation Plan

> **Status:** Approved architecture & product specification — ready for phased execution.
> **Scope:** Solo-creator course platform (Next.js 16.5, React 19.3, TypeScript, Tailwind CSS 4, Shadcn UI, Neon Postgres + Drizzle ORM + Neon Auth, Polar, ImageKit, Sentry, Vercel).

---

## 1. Product Overview & Confirmed Scope

### Users & Roles
- **Admin / Instructor (sole creator):** `role = 'admin'` in Postgres, assigned only via CLI seed/bootstrap script or env bootstrap — never assignable via public UI, enforced server-side on every admin route, action, and API endpoint.
- **Students:** `role = 'student'`. Sign up via Email/Password or Google OAuth, purchase single courses, subscribe monthly, or buy lifetime access, watch courses, and track progress.
- **Visitors (logged-out):** Can browse the landing page, view published course sales pages, and watch free preview lessons directly in the lesson player (progress persists only when signed in). Clicking any Buy/Subscribe button prompts sign-in/sign-up before redirecting to Polar Checkout.

### Monetization & Canonical Access Rules
- **Pricing options (USD, stored in cents on records matching Polar):**
  1. **Single Course** (~\$25 one-time) — lifetime access to that specific course.
  2. **Monthly All-Access** (~\$50/mo) — full access to all published courses while active.
  3. **Lifetime All-Access** (~\$250 one-time) — permanent access to all current and future courses.
- **Lesson Access Rule (single source of truth):** A user can watch a lesson video or download its attachments if **any** of the following is true:
  1. `lesson.isFreePreview === true`
  2. `user.role === 'admin'`
  3. User holds an `active` **Lifetime** entitlement
  4. User holds a **Monthly** subscription with status `active` or `canceled_at_period_end` AND `now < currentPeriodEnd`
  5. User holds an `active` **Single Course** entitlement for `lesson.courseId`
- **Billing Integrity Rules:**
  - **Polar webhooks are the sole source of truth** for granting and revoking access (never the checkout success URL).
  - Post-checkout `/checkout/success` displays a brief *"Confirming your purchase..."* state polling the server (up to ~15s) until the webhook grants access, then redirects/unlocks automatically.
  - Cancelled monthly subscriptions retain access until `currentPeriodEnd` (`subscription.canceled` keeps access; `subscription.revoked` revokes access).
  - **Full refunds** revoke only that specific entitlement (unrelated owned entitlements stay intact). **Partial refunds** (e.g., goodwill discounts) preserve access.
  - Buying **Lifetime** while holding an active **Monthly** subscription triggers immediate cancellation of the monthly subscription via the Polar API inside the webhook handler.
  - No automatic pro-rated credit for prior single-course purchases when upgrading to Monthly or Lifetime in v1.
  - Duplicate purchase prevention on both UI (hide/adapt buy buttons when already owned or all-access) and server (reject checkout creation for already-owned items).
  - Billing management handled exclusively via Polar Customer Portal.

### Explicitly Out of Scope (v1)
- Gamification (XP, streaks, leaderboards)
- Built-in forum or community (covered later via Discord + Polar Benefits)
- Mobile app, live streaming, multiple instructors, multiple languages
- Custom billing or invoice UI
- Marketing/announcement emails (v2 via Resend; Polar already sends receipts)

### V2-Ready (Design Unblocked Without Over-Engineering v1)
- Polar Benefits (Discord role / GitHub repo access) via `polarProductId` + `polarCustomerId`
- Polar discount codes and bundles (handled natively by Polar Checkout)
- Lesson Q&A / comments with instructor badge (`lessons.id` FK + `user_profiles.role`)
- Searchable lesson transcripts & captions (`lesson_transcripts` table + pg_trgm / full-text index)
- Per-lesson AI tutor via Neon AI Gateway using lesson transcripts
- Lifecycle/announcement emails via Resend (already wired into Neon Console SMTP for v1 auth)
- "Coming soon" courses with waitlist (`courses.status` enum extensible with `'coming_soon'`)
- Admin drop-off analytics (queryable directly from `lesson_progress` timestamps)

---

## 2. Tech Stack & Verified Versions

### Already Installed in Workspace (`package.json`)
- `next`: `16.5.3` (App Router, Turbopack, `cacheComponents: true`, `partialPrefetching: true`)
- `react` / `react-dom`: `19.3.1`
- `tailwindcss` / `@tailwindcss/turbopack`: `4.3.3`
- `typescript`: `^5`
- `eslint` / `eslint-config-next`: `16.5.3`

### Packages to Add During Implementation
| Category | Packages | Purpose |
| --- | --- | --- |
| **Database & ORM** | `drizzle-orm`, `@neondatabase/serverless`, `drizzle-kit` (dev), `tsx` (dev) | Neon Postgres serverless driver, typed schema & migrations, admin seed script |
| **Auth** | `@neondatabase/auth` | Managed Better Auth in `neon_auth` schema (`createNeonAuth`, handler, session checks) |
| **Payments** | `@polar-sh/sdk` | Polar Checkout creation, Customer Portal sessions, subscription cancellation, Standard Webhooks verification |
| **Media** | `@imagekit/next`, `imagekit`, `@imagekit/video-player` | Direct browser upload auth params, server URL signing, HLS adaptive video player with `signerFn` |
| **UI & Styling** | `shadcn` (CLI), `lucide-react`, `next-themes`, `class-variance-authority`, `clsx`, `tailwind-merge`, `@tailwindcss/typography` | Shadcn UI components, Light/Dark mode toggle, GFM typography |
| **Forms & Validation** | `zod`, `react-hook-form`, `@hookform/resolvers` | Shared client/server validation |
| **Markdown** | `react-markdown`, `remark-gfm`, `rehype-sanitize` | Safe GitHub Flavored Markdown rendering |
| **Drag & Drop** | `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` | Admin section & lesson reordering |
| **Observability** | `@sentry/nextjs` | Server, client (`instrumentation-client.ts`), edge, and webhook error tracking |
| **Testing** | `vitest`, `@vitejs/plugin-react`, `@playwright/test` | Unit/integration tests for access & webhooks + Playwright E2E flows |

---

## 3. System Architecture & Next.js 16.5 Conventions

```mermaid
flowchart TB
    Browser["Browser (Student / Visitor / Admin)"]
    Proxy["Next.js 16 proxy.ts (Optimistic Route Redirects)"]
    App["Next.js 16.5 App Router (RSC, Server Actions, Route Handlers)"]
    NeonDB["Neon Postgres (public schema via Drizzle ORM)"]
    NeonAuth["Neon Auth (Managed Better Auth, neon_auth schema)"]
    Resend["Resend SMTP (Configured in Neon Console)"]
    Polar["Polar (Checkout, Subscriptions, Customer Portal, Webhooks)"]
    ImageKit["ImageKit (Private Videos/Files, HLS ABR, Direct Uploads)"]
    Sentry["Sentry (Errors, Webhook Alerts, Performance)"]

    Browser --> Proxy --> App
    Browser -- "Direct upload (auth params)" --> ImageKit
    Browser -- "HLS stream & segments (signed URLs via signerFn)" --> ImageKit
    Browser -- "Checkout & Customer Portal redirects" --> Polar

    App -- "Drizzle queries & transactions" --> NeonDB
    App -- "Auth proxy & session verification" --> NeonAuth
    NeonAuth -- "Password reset emails (prod)" --> Resend
    App -- "Create checkout, portal, cancel sub, sync product" --> Polar
    Polar -- "Verified Standard Webhooks (POST /api/webhooks/polar)" --> App
    App -- "Upload auth params & short-lived signed URLs" --> ImageKit
    App -. "Errors & traces" .-> Sentry
    Browser -. "Client errors" .-> Sentry
```

### Critical Next.js 16.5.3 Rules (Verified Against `node_modules/next/dist/docs/`)
1. **`proxy.ts` replaces `middleware.ts`:** Place `proxy.ts` at the project root alongside `app/` and export `proxy(request: NextRequest)`. Use it strictly for fast optimistic UX redirects (e.g., redirecting unauthenticated users away from `/dashboard`, `/account`, `/admin` when no session cookie is present). **Never rely on `proxy.ts` alone for security** — enforce full session + role checks inside Server Components, Server Actions, and Route Handlers.
2. **`cacheComponents: true` & `partialPrefetching: true` (already enabled in `next.config.ts`):**
   - Public catalog queries (`getPublishedCourses()`, `getPublishedCourseBySlug(slug)`) use `'use cache'` with `cacheLife('hours')` and `cacheTag('courses', `course:${slug}`)`.
   - Admin Server Actions invalidate affected caches immediately with `updateTag(...)` for read-your-own-writes.
   - Route Handlers (such as Polar webhooks if needed) use `revalidateTag(tag, 'max')`.
   - Every Server Component that reads runtime data (`cookies()`, `headers()`, `auth.getSession()`, `searchParams`, or uncached per-user DB queries) **must** sit inside a `<Suspense>` boundary so pages stream cleanly without triggering `blocking-route` errors.
3. **Async Request APIs:** Always `await params`, `await searchParams`, `await cookies()`, and `await headers()`.
4. **Root Directory Structure:** Preserve the existing root-level `app/` layout (no `src/` prefix), using `@/*` path alias mapped to `./*`:
   ```text
   app/                   # Routes, layouts, API handlers, sitemap, robots, OG
   components/            # Shared UI (ui/, marketing/, player/, dashboard/, admin/)
   config/                # Centralized site/brand/pricing config (site.ts)
   db/                    # Drizzle schema, Neon client, migrations, seed scripts
   lib/                   # Auth, Polar, ImageKit, entitlements, validation, rate-limit
   tests/                 # Vitest unit/integration + Playwright E2E
   proxy.ts               # Next.js 16 request proxy
   instrumentation.ts     # Sentry server/edge registration + onRequestError
   instrumentation-client.ts # Sentry client init + router transition tracking
   ```

---

## 4. Database Schema (Drizzle ORM on Neon Postgres)

Neon Auth manages authentication identities and sessions inside the `neon_auth` schema (cloned automatically on Neon preview branches). Application data lives in the `public` schema, keyed by `userId` (`text`, matching Neon Auth's user ID) so our Drizzle migrations stay cleanly decoupled from Neon's managed schema.

### Tables & Relationships

```mermaid
erDiagram
    user_profiles ||--o{ entitlements : "owns (nullable on delete)"
    user_profiles ||--o{ lesson_progress : "tracks"
    courses ||--o{ sections : "has"
    sections ||--o{ lessons : "contains"
    lessons ||--o{ lesson_resources : "attaches"
    lessons ||--o{ lesson_progress : "recorded in"
    courses ||--o{ entitlements : "single-course access"
```

#### 1. `user_profiles`
| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `text` | PK — matches Neon Auth `user.id` |
| `email` | `text` | `NOT NULL`, indexed |
| `displayName` | `text` | `NOT NULL` |
| `role` | `enum('student', 'admin')` | `NOT NULL`, default `'student'` |
| `polarCustomerId` | `text` | Nullable, unique, indexed (populated on first Polar interaction/webhook) |
| `createdAt` | `timestamptz` | `NOT NULL`, default `now()` |
| `updatedAt` | `timestamptz` | `NOT NULL`, default `now()` |

> **Profile Sync:** Lazily upserted via `ensureUserProfile(sessionUser)` (`getAuthenticatedProfile`) on first authenticated server request (and on sign-up/webhook). Matching `ADMIN_EMAIL` alone must never promote an unverified account when Neon Auth allows unverified sessions: automatic admin promotion requires verified email ownership (`sessionUser.emailVerified === true` and `sessionUser.email.toLowerCase() === process.env.ADMIN_EMAIL?.toLowerCase()`) or an explicitly configured Auth user ID (`ADMIN_USER_ID`), and `npm run db:seed-admin` likewise requires a verified `neon_auth.user` email match or an explicit `--user-id <auth-user-id>`. Ordinary student sign-up and access remain separate and unaffected.

#### 2. `courses`
| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | PK, default `gen_random_uuid()` |
| `slug` | `text` | `NOT NULL`, unique |
| `title` | `text` | `NOT NULL` |
| `subtitle` | `text` | Nullable (short marketing hook for cards/SEO) |
| `description` | `text` | `NOT NULL` (markdown/rich summary for sales page) |
| `thumbnailPath` | `text` | Nullable (ImageKit public path) |
| `previewVideoPath` | `text` | Nullable (ImageKit path for dedicated course trailer) |
| `previewVideoStatus` | `enum('none', 'processing', 'ready', 'failed')` | `NOT NULL`, default `'none'` |
| `priceCents` | `integer` | `NOT NULL`, default `2500` (USD cents, matching Polar) |
| `polarProductId` | `text` | Nullable, unique (linked to Polar single-course product) |
| `status` | `enum('draft', 'published', 'archived')` | `NOT NULL`, default `'draft'` |
| `sortOrder` | `integer` | `NOT NULL`, default `0` |
| `createdAt` / `updatedAt` | `timestamptz` | `NOT NULL` |

#### 3. `sections`
| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `courseId` | `uuid` | FK → `courses.id` (`ON DELETE CASCADE`), indexed |
| `title` | `text` | `NOT NULL` |
| `position` | `integer` | `NOT NULL` |
| `createdAt` / `updatedAt` | `timestamptz` | `NOT NULL` |

#### 4. `lessons`
| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `courseId` | `uuid` | FK → `courses.id` (`ON DELETE CASCADE`), indexed (denormalized for fast unique slug & queries) |
| `sectionId` | `uuid` | FK → `sections.id` (`ON DELETE CASCADE`), indexed |
| `slug` | `text` | `NOT NULL`, unique composite `(courseId, slug)` |
| `title` | `text` | `NOT NULL` |
| `markdownContent` | `text` | Nullable (optional GFM content) |
| `videoPath` | `text` | Nullable (ImageKit private path, e.g. `/private/videos/{courseId}/{lessonId}.mp4`) |
| `videoDurationSeconds` | `integer` | Nullable |
| `videoStatus` | `enum('none', 'processing', 'ready', 'failed')` | `NOT NULL`, default `'none'` |
| `isFreePreview` | `boolean` | `NOT NULL`, default `false` |
| `position` | `integer` | `NOT NULL` |
| `createdAt` / `updatedAt` | `timestamptz` | `NOT NULL` |

#### 5. `lesson_resources` (Attachments & External Links)
| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `lessonId` | `uuid` | FK → `lessons.id` (`ON DELETE CASCADE`), indexed |
| `type` | `enum('file', 'link')` | `NOT NULL` |
| `title` | `text` | `NOT NULL` |
| `filePath` | `text` | Nullable (ImageKit private path when `type = 'file'`) |
| `fileSizeBytes` | `integer` | Nullable |
| `mimeType` | `text` | Nullable |
| `externalUrl` | `text` | Nullable (validated `https://` URL when `type = 'link'`) |
| `position` | `integer` | `NOT NULL`, default `0` |
| `createdAt` | `timestamptz` | `NOT NULL` |

#### 6. `entitlements`
| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `userId` | `text` | Nullable FK → `user_profiles.id` (`ON DELETE SET NULL` for anonymized accounting on self-serve account deletion), indexed |
| `type` | `enum('course', 'monthly', 'lifetime')` | `NOT NULL` |
| `courseId` | `uuid` | Nullable FK → `courses.id` (`ON DELETE RESTRICT` — prevents hard-deleting a purchased course) |
| `status` | `enum('active', 'canceled_at_period_end', 'revoked', 'refunded')` | `NOT NULL` |
| `polarOrderId` | `text` | Nullable, unique (for one-time course/lifetime orders) |
| `polarSubscriptionId` | `text` | Nullable, unique (for monthly subscriptions) |
| `polarProductId` | `text` | `NOT NULL` |
| `polarCustomerId` | `text` | Nullable, indexed |
| `amountCents` | `integer` | Nullable (USD cents paid, for audit/partial-refund comparison) |
| `refundedCents` | `integer` | `NOT NULL`, default `0` |
| `currentPeriodEnd` | `timestamptz` | Nullable (required for `monthly`) |
| `grantedAt` | `timestamptz` | `NOT NULL`, default `now()` |
| `revokedAt` | `timestamptz` | Nullable |
| `updatedAt` | `timestamptz` | `NOT NULL`, default `now()` |

> **Deletion & Unpublishing Invariants:**
> - `entitlements.courseId` uses `ON DELETE RESTRICT`: any course with at least one entitlement/order cannot be hard-deleted (admin UI disables Delete and offers **Archive** or **Unpublish to Draft** instead).
> - Unpublishing a course (`status = 'draft'`) removes it from `/` and `/courses/[slug]` for non-owners, while users who hold a direct `course` entitlement still see it in `/dashboard` and can continue watching.
> - Draft lessons or sections with no purchases cascade-delete their `lesson_resources` and `lesson_progress` cleanly (with ImageKit asset cleanup attempted best-effort).

#### 7. `lesson_progress`
| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `userId` | `text` | FK → `user_profiles.id` (`ON DELETE CASCADE`) |
| `lessonId` | `uuid` | FK → `lessons.id` (`ON DELETE CASCADE`) |
| `courseId` | `uuid` | FK → `courses.id` (`ON DELETE CASCADE`), indexed (fast per-course % aggregation) |
| `watchedSeconds` | `integer` | `NOT NULL`, default `0` |
| `completedAt` | `timestamptz` | Nullable (set automatically at ≥90% watched or manually toggled) |
| `lastWatchedAt` | `timestamptz` | `NOT NULL`, default `now()` |
| *Primary Key* | `(userId, lessonId)` | Composite PK |

#### 8. `webhook_events`
| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `text` | PK — Standard Webhooks `webhook-id` header (idempotency key) |
| `type` | `text` | `NOT NULL` (e.g. `order.paid`, `subscription.updated`) |
| `status` | `enum('processing', 'processed', 'failed')` | `NOT NULL` |
| `payloadHash` | `text` | Optional SHA-256 fingerprint for debugging without storing sensitive PII |
| `errorMessage` | `text` | Nullable |
| `receivedAt` | `timestamptz` | `NOT NULL`, default `now()` |
| `processedAt` | `timestamptz` | Nullable |

---

## 5. Entitlement Engine & Polar Billing Integration

### 5.1 Pure Access Evaluation (`lib/entitlements.ts`)
Centralize all access decisions in pure, unit-tested functions:
- `hasActiveLifetime(entitlements, now)` → any `type === 'lifetime' && status === 'active'`
- `hasActiveMonthly(entitlements, now)` → any `type === 'monthly' && (status === 'active' || status === 'canceled_at_period_end') && currentPeriodEnd > now`
- `hasAllAccess(entitlements, now)` → `hasActiveLifetime || hasActiveMonthly`
- `ownsCourse(entitlements, courseId, now)` → `hasAllAccess || any(type === 'course' && e.courseId === courseId && status === 'active')`
- `canAccessLesson({ userRole, lesson, entitlements, now })` → `lesson.isFreePreview || userRole === 'admin' || ownsCourse(entitlements, lesson.courseId, now)`
- `getCoursePurchaseOptions({ entitlements, courseId, now })` → computes exact CTA state for course sales & landing pages:
  - Has Lifetime → show *"Included in Lifetime Access — Start/Continue Watching"*, hide all buy/subscribe buttons.
  - Has Active Monthly → show *"Included in Monthly Access — Watch Now"* + optional *"Upgrade to Lifetime"*, hide single-course buy button & monthly subscribe button.
  - Owns this Course only → show *"Continue Watching"* for this course; keep Monthly & Lifetime upgrade buttons visible on pricing section.
  - Owns nothing → show Buy Course (\$25), Monthly (\$50/mo), and Lifetime (\$250).

### 5.2 Checkout Creation (`POST /api/polar/checkout`)
1. Require authenticated user (`requireUser()`).
2. Validate payload (`{ plan: 'course' | 'monthly' | 'lifetime', courseId?: string }`) via Zod.
3. Server-side duplicate guard:
   - Reject (`409 Conflict`) if user already has `lifetime`.
   - Reject (`409 Conflict`) if `plan === 'monthly'` and user already has active `monthly`.
   - Reject (`409 Conflict`) if `plan === 'course'` and `ownsCourse(entitlements, courseId)` is already true (including all-access holders).
4. Resolve `polarProductId`:
   - `monthly` → `process.env.POLAR_MONTHLY_PRODUCT_ID`
   - `lifetime` → `process.env.POLAR_LIFETIME_PRODUCT_ID`
   - `course` → `course.polarProductId` (must be `published` and have a linked Polar Product ID)
5. Call `polar.checkouts.create({ products: [polarProductId], externalCustomerId: user.id, customerEmail: user.email, successUrl: `${APP_URL}/checkout/success?checkout_id={CHECKOUT_ID}&next=${encodedNext}`, metadata: { userId: user.id, plan, courseId } })`.
6. Return `{ url: checkout.url }` and redirect client.

### 5.3 Polar Webhook Handler (`POST /api/webhooks/polar`)
1. Read raw body via `await req.text()` and validate Standard Webhooks signature via `validateEvent(body, headers, process.env.POLAR_WEBHOOK_SECRET!)` (return `403` on invalid signature).
2. Extract `webhookId = headers['webhook-id']`. Insert into `webhook_events` (`ON CONFLICT DO NOTHING`):
   - If already `processed`, immediately return `200 { deduplicated: true }`.
   - If `failed`, allow retry by resetting status to `processing`.
3. Resolve internal `userId` from `event.data.customer?.externalId` (falling back to `metadata.userId`, or matching `polarCustomerId` in `user_profiles`). Upsert `user_profiles.polarCustomerId`.
4. Dispatch by event type:
   - **`order.paid`** (one-time purchases: single course or lifetime; skip renewal orders for subscriptions since those are handled by `subscription.*`):
     - Match `productId` against `POLAR_LIFETIME_PRODUCT_ID` or `courses.polarProductId`.
     - Upsert `entitlements` row keyed by `polarOrderId` with `status = 'active'`, `amountCents`.
     - **Monthly → Lifetime rule:** If this order grants `lifetime`, query active/canceling `monthly` entitlements for `userId`. For each active `polarSubscriptionId`, call Polar API to cancel **immediately** (`polar.subscriptions.revoke` / immediate cancellation per Polar SDK 2026 spec). If the Polar API call fails transiently, log to Sentry, mark `webhook_events` as `failed`, and return **500** so Polar retries (entitlement upsert remains idempotent).
   - **`order.refunded`** (or `refund.created` / `order.updated` with refunded status):
     - Locate entitlement by `polarOrderId`.
     - Update `refundedCents`.
     - **Full vs. Partial refund rule:** Only when `refundedCents >= amountCents` (or Polar marks order `fully_refunded`), set `status = 'refunded'` and `revokedAt = now()`. Partial goodwill refunds keep `status = 'active'`.
     - Other unrelated entitlements owned by the user are untouched.
   - **`subscription.created` / `subscription.active` / `subscription.updated`**:
     - Only for `POLAR_MONTHLY_PRODUCT_ID`.
     - Upsert `entitlements` row keyed by `polarSubscriptionId`:
       - If Polar status is `active` and `cancelAtPeriodEnd === false` → `status = 'active'`, update `currentPeriodEnd`.
       - If Polar status is `active` and `cancelAtPeriodEnd === true` → `status = 'canceled_at_period_end'`, update `currentPeriodEnd`.
       - If Polar status is `revoked` / `canceled` (ended) → `status = 'revoked'`, `revokedAt = now()`.
   - **`subscription.canceled`**:
     - Mark `status = 'canceled_at_period_end'` and preserve `currentPeriodEnd` (access remains valid until period ends).
   - **`subscription.revoked`**:
     - Mark `status = 'revoked'`, `revokedAt = now()` (access ends immediately).
   - **`subscription.uncanceled`**:
     - Restore `status = 'active'` and updated `currentPeriodEnd`.
5. Mark `webhook_events.status = 'processed'`, call `revalidateTag(\`entitlements:${userId}\`, 'max')`, return `200`.
6. Any unexpected exception marks `webhook_events.status = 'failed'`, calls `Sentry.captureException(err, { tags: { webhookId, eventType } })`, and returns `500` so Polar retries with exponential backoff.

### 5.4 Customer Portal (`POST /api/polar/portal`)
- Authenticated user clicks **"Manage Billing"** in `/account`.
- Server resolves `polarCustomerId` (from `user_profiles` or `polar.customers.getStateExternal({ externalId: user.id })`).
- If user has never purchased anything yet, return a friendly message (*"No billing history yet"*).
- Otherwise create a Polar Customer Portal session via `polar.customerPortal.sessions.create({ customerId })` and redirect to `session.url`.

### 5.5 Post-Checkout Confirmation Flow (`/checkout/success`)
- Polls `GET /api/entitlements/status?checkout_id=...` every 1.5s for up to 15 seconds (10 attempts).
- Endpoint checks whether an `active` entitlement now exists for the user (and matches the purchased product/course if passed).
- Once detected, shows success confirmation and redirects directly into the purchased course or `/dashboard`.
- If still pending after 15s (e.g., slow webhook), shows a calm message: *"Payment received — we're finishing activation. Refresh your dashboard in a moment or contact support if access doesn't appear."*

---

## 6. Authentication, Authorization & Account Deletion

### Neon Auth Setup (`lib/auth/server.ts` & `lib/auth/client.ts`)
- Initialize `createNeonAuth({ baseURL: process.env.NEON_AUTH_BASE_URL!, secret: process.env.NEON_AUTH_COOKIE_SECRET! })`.
- Expose catch-all route handler at `app/api/auth/[...all]/route.ts`.
- Enable **Email + Password** and **Google OAuth** in Neon Console (with Google Client ID/Secret and trusted callback domains for localhost, Vercel preview wildcard, and production domain).
- Configure **Resend SMTP** in Neon Console (`smtp.resend.com`, port `465`, verified sending subdomain e.g. `auth.yourdomain.com`) for production password-reset emails (zero custom email code in v1).

### Server Authorization Helpers (`lib/auth/guards.ts`)
- `getCurrentUser()`: calls `auth.getSession()`, returns `{ id, email, displayName, role, polarCustomerId } | null` (lazily ensuring `user_profiles` exists).
- `requireUser()`: redirects to `/sign-in?next=...` (in RSC/Server Actions) or returns `401` (in Route Handlers).
- `requireAdmin()`: calls `requireUser()` and verifies `user.role === 'admin'`; otherwise calls `notFound()` / returns `403` (never leaks admin existence).

### Self-Serve Account Deletion (`deleteAccountAction`)
1. UI displays a destructive confirmation modal:
   - Explicitly warns if the user has an active Monthly subscription (*"Your monthly subscription will be cancelled immediately and you will lose access to all purchased courses."*) or Lifetime/Single-course access.
   - Requires typing `DELETE` to confirm.
2. Server Action execution order:
   - Verify authenticated user (`requireUser()`) and block self-deletion if `user.role === 'admin'` (safety guard so sole instructor cannot accidentally lock themselves out).
   - If user has any active/canceling `monthly` Polar subscription, cancel it immediately via Polar API. (If Polar API fails, abort and surface an error + report to Sentry so the user is never billed after deleting their account.)
   - Inside a Drizzle DB transaction:
     - Set `entitlements.userId = null` (keeps anonymized financial/audit records and prevents foreign-key errors).
     - Delete `lesson_progress` rows (or let `ON DELETE CASCADE` clean them).
     - Delete `user_profiles` row.
   - Delete user from Neon Auth and clear session cookie.
   - Redirect to `/?account_deleted=1`.

---

## 7. ImageKit Media Pipeline (Protected HLS Video & Private Files)

### Folder & Access Policy on ImageKit
- `/public/thumbnails/*` — Course cover images (public CDN delivery, optimized with `@imagekit/next` `<Image>`).
- `/public/trailers/*` — Course sales-page preview trailers (public or HLS public streaming so visitors watch immediately on `/courses/[slug]`).
- `/private/videos/{courseId}/{lessonId}/*` — Paid & preview lesson videos (**private files / signed URLs enforced** in ImageKit Media Library settings so unsigned raw `.mp4` URLs return `403`).
- `/private/attachments/{courseId}/{lessonId}/*` — Downloadable zips, PDFs, slides (**private files**; served only via short-lived signed download URLs).

### Direct Browser Uploads (Admin Only)
1. Admin selects a video (≤ 2 GB), attachment (≤ 100 MB), or thumbnail (≤ 10 MB).
2. Client calls `POST /api/admin/imagekit-auth` (protected by `requireAdmin()`).
3. Server validates upload intent (`thumbnail | trailer | lesson_video | attachment`), returns `getUploadAuthParams({ privateKey, publicKey })` plus the enforced target `folder` and `isPrivateFile` flag (`true` for lesson videos and attachments).
4. Client uploads directly from browser to ImageKit using `upload()` from `@imagekit/next` with live progress bar (bypasses Vercel's 4.5 MB request body limit).
5. For videos (`trailer` or `lesson_video`):
   - Trigger ImageKit post-upload ABS/HLS transformation (`ik-master.m3u8`, resolutions `360_480_720_1080`) or configure an upload transformation rule so renditions pre-encode immediately.
   - Save `videoPath` and `videoStatus = 'processing'` on the lesson/course record.
   - Provide an ImageKit webhook endpoint (`POST /api/webhooks/imagekit`) or admin status check button to flip `videoStatus` to `'ready'` (or `'failed'` with retry action) once HLS encoding completes.

### Protected HLS Playback (`POST /api/media/sign-video`)
1. Lesson player uses `@imagekit/video-player` pointing at the lesson's HLS manifest path (`https://ik.imagekit.io/<id>/private/videos/.../ik-master.m3u8?tr=sr-360_480_720_1080`).
2. Every manifest, resolution playlist, and segment request triggers `signerFn(url)` → `POST /api/media/sign-video` with `{ lessonId, url }`.
3. Server handler:
   - Applies lightweight per-user/IP rate limiting.
   - Loads `lesson` and verifies `url` strictly belongs to `lesson.videoPath` on our `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT` (prevents arbitrary URL signing oracle!).
   - Runs `canAccessLesson({ userRole, lesson, entitlements })` (allows logged-out visitors if `lesson.isFreePreview === true`).
   - Returns signed URL via `imagekit.url({ src: url, signed: true, expireSeconds: 300 })` (5-minute TTL).
4. While a newly uploaded video is still `processing`, Admin sees a processing badge (and can preview); students see a clean *"Video is being processed — check back shortly"* placeholder instead of a broken player.

### Protected Attachment Downloads (`GET /api/media/download/[resourceId]`)
1. Validates `resourceId`, loads `lesson_resources` + parent `lesson`.
2. Verifies `canAccessLesson(...)`.
3. Generates a 120-second signed ImageKit URL with `ik-attachment=true` (`Content-Disposition: attachment`) and returns `302 Redirect` to the signed URL.

---

## 8. Complete Route Map, Caching & SEO Plan

### Pages
| Route | Audience | Rendering & Caching (Next.js 16.5) | SEO |
| --- | --- | --- | --- |
| `/` | Public | Static shell + `'use cache'` (`cacheTag('courses')`) catalog + `<Suspense>` user-aware nav/pricing CTAs | `index, follow`, OG metadata |
| `/courses/[slug]` | Public | `'use cache'` (`cacheTag('course:' + slug)`) course/curriculum + `<Suspense>` ownership-aware buy CTA bar | `index, follow`, dynamic OG, `Course` JSON-LD |
| `/courses/[slug]/lessons/[lessonSlug]` | Public (preview) / Student (paid) | Dynamic inside `<Suspense>`; checks `canAccessLesson`, renders player or paywall CTA | `noindex, nofollow` |
| `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password` | Public | Dynamic auth forms | `noindex, nofollow` |
| `/checkout/success` | Student | Dynamic polling confirmation UI | `noindex, nofollow` |
| `/dashboard` | Student | Dynamic inside `<Suspense>` ("Continue Watching", "My Courses", progress bars) | `noindex, nofollow` |
| `/account` | Student | Dynamic inside `<Suspense>` (profile, password, Polar portal, delete account) | `noindex, nofollow` |
| `/admin` | Admin | Redirect to `/admin/courses` | `noindex, nofollow` |
| `/admin/courses` | Admin | Dynamic course list + create/status/archive actions | `noindex, nofollow` |
| `/admin/courses/[courseId]` | Admin | Course metadata, thumbnail/trailer uploader, Polar Product ID + "Sync price from Polar", drag-and-drop Section/Lesson tree | `noindex, nofollow` |
| `/admin/courses/[courseId]/lessons/[lessonId]` | Admin | Video uploader + encoding status, GFM Markdown editor (with preview tab), free preview toggle, attachments & links manager | `noindex, nofollow` |
| `/admin/users` | Admin | Read-only user table: search (name/email), tier filter, expandable owned courses & subscription details, Polar dashboard link | `noindex, nofollow` |

### Metadata & Discovery Files
- `app/sitemap.ts` — Dynamically lists `/` and all `published` `/courses/[slug]` URLs (with `lastModified`).
- `app/robots.ts` — Allows `/` and `/courses/*`; disallows `/admin`, `/dashboard`, `/account`, `/api`, `/checkout`, `/sign-in`, `/sign-up`.
- `app/courses/[slug]/opengraph-image.tsx` (or ImageKit-transformed OG URL in `generateMetadata`) — Clean dynamic social preview cards per published course.
- `Course` + `Offer` JSON-LD structured data injected on `/courses/[slug]`.

### API Route Handlers
- `GET/POST /api/auth/[...all]` — Neon Auth proxy handler.
- `POST /api/polar/checkout` — Authenticated checkout session creation with duplicate guard.
- `POST /api/polar/portal` — Authenticated Polar Customer Portal session redirect.
- `POST /api/webhooks/polar` — Verified, idempotent Polar webhook processor.
- `GET /api/entitlements/status` — Lightweight polling endpoint for `/checkout/success`.
- `POST /api/media/sign-video` — Entitlement-checked, path-validated HLS URL signer.
- `GET /api/media/download/[resourceId]` — Entitlement-checked private attachment download redirect.
- `POST /api/progress` — Throttled playback timestamp upsert (`watchedSeconds`, 90% auto-complete).
- `POST /api/admin/imagekit-auth` — Admin-only upload signature generator.
- `POST /api/admin/polar/sync-product` — Admin-only fetch of Polar product price/title to keep local `priceCents` aligned.
- `POST /api/webhooks/imagekit` — Optional verified webhook to update `videoStatus` (`ready` / `failed`) when HLS encoding completes.

---

## 9. UI, Design System & Key UX Details

- **Visual Direction:** Clean, high-contrast minimalist Shadcn UI (`new-york` style, crisp neutral surfaces, subtle borders, refined typography), with Light & Dark theme toggle via `next-themes` (`defaultTheme="system"`, no hydration flash).
- **Responsive Layout:**
  - **Landing & Sales Pages:** Responsive 1→2→3 column course grid, sticky/clear pricing summary card on desktop, clean bottom/inline CTA on mobile.
  - **Lesson Player:** Desktop two-pane layout (main 16:9 HLS video + tabs/sections for Written Content & Resources on the left; scrollable Curriculum Sidebar with completion checkmarks & lock icons on the right). Mobile/tablet collapses curriculum into an accessible slide-over Sheet/Drawer or tab below the video.
  - **Admin Studio:** Desktop-optimized sidebar navigation (`Courses`, `Users`, `View Live Site`), drag-and-drop sortable curriculum tree (`@dnd-kit`), upload progress bars with cancel/retry, and clear status pills (`Draft`, `Published`, `Archived`, `Encoding`, `Ready`).
- **Progress & Resume Behavior:**
  - Video player initializes at `lesson_progress.watchedSeconds` (if `< 95%` of duration; starts at `0` if rewatching a finished video).
  - Client debounces/throttles `POST /api/progress` every ~10 seconds during playback, plus on `pause`, `ended`, and `visibilitychange` (via `navigator.sendBeacon` fallback).
  - Automatically marks `completedAt = now()` once `watchedSeconds / duration >= 0.9`, while keeping a manual **"Mark as Complete / Incomplete"** Server Action toggle visible below the player.
  - Course % complete = `round((completedLessons / totalLessons) * 100)` across all lessons in the course.
- **Markdown Content:** Rendered with `react-markdown` + `remark-gfm` + `rehype-sanitize` styled via `@tailwindcss/typography` (`prose dark:prose-invert`).
- **States:** Explicit skeletons (`loading.tsx`), clean empty states (no courses yet, no enrolled courses yet, no search matches in Admin Users), toast feedback (`sonner`), and `error.tsx` / `global-error.tsx` wired to Sentry.

---

## 10. Security, Observability & Environments

### Security Hardening
- Server-only secrets (`DATABASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`, `IMAGEKIT_PRIVATE_KEY`, `SENTRY_AUTH_TOKEN`) never prefixed with `NEXT_PUBLIC_`.
- Signing oracle protection on `/api/media/sign-video`: strictly verify requested URL starts with `${IMAGEKIT_URL_ENDPOINT}${lesson.videoPath}` before signing.
- Rate limiting on `/api/media/sign-video`, `/api/polar/checkout`, and `/api/progress` (lightweight in-memory/edge token bucket or Neon-safe throttle) to prevent scraping/abuse.
- Markdown HTML sanitization (`rehype-sanitize`) and strict `https://` protocol validation on external lesson links (blocking `javascript:` URLs).
- Standard Webhooks cryptographic verification on Polar webhooks; never trust client-supplied prices or `checkout_id` alone.
- `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and strict CSP-compatible headers configured in `next.config.ts`.

### Observability (Sentry)
- `instrumentation.ts` registers Node/Edge configs (`sentry.server.config.ts`, `sentry.edge.config.ts`) and exports `onRequestError = Sentry.captureRequestError`.
- `instrumentation-client.ts` initializes browser Sentry and tracks App Router transitions.
- `app/global-error.tsx` captures uncaught React render errors.
- Polar webhook failures, Polar subscription-cancellation errors during Lifetime upgrade or Account Deletion, and ImageKit signing errors explicitly attach structured context (event ID, user ID hash, error type) — zero secrets/PII logged.

### Environments & Environment Variables
| Environment | Hosting / DB | Polar | Auth Email (Neon Console) |
| --- | --- | --- | --- |
| **Local Dev** | `next dev` + Neon dev branch | Polar Sandbox + `polar webhook listen` CLI | Neon default test sender |
| **Preview (PRs)** | Vercel Preview + Neon auto-branch | Polar Sandbox | Neon default test sender |
| **Production** | Vercel Production + Neon `main` branch | Polar Production | Resend SMTP (verified domain) |

**Required `.env.example` keys:**
```env
# App
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Neon Postgres & Auth
DATABASE_URL=
NEON_AUTH_BASE_URL=
NEON_AUTH_COOKIE_SECRET=
ADMIN_EMAIL=

# Polar
POLAR_ACCESS_TOKEN=
POLAR_WEBHOOK_SECRET=
POLAR_ENVIRONMENT=sandbox # sandbox | production
POLAR_ORGANIZATION_SLUG=
POLAR_MONTHLY_PRODUCT_ID=
POLAR_LIFETIME_PRODUCT_ID=

# ImageKit
NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY=
NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT=
IMAGEKIT_PRIVATE_KEY=
IMAGEKIT_WEBHOOK_SECRET=

# Sentry
NEXT_PUBLIC_SENTRY_DSN=
SENTRY_DSN=
SENTRY_ORG=
SENTRY_PROJECT=
SENTRY_AUTH_TOKEN=
```

---

## 11. Phased Implementation Roadmap

### Phase 0 — Foundation & Tooling
- Install dependencies, initialize Shadcn UI (`new-york`, Tailwind v4) + `next-themes`, create `config/site.ts` and `.env.example`.
- Wire Sentry (`instrumentation.ts`, `instrumentation-client.ts`, `sentry.*.config.ts`, `withSentryConfig` in `next.config.ts`, `app/global-error.tsx`).
- Verify `npm run build` and `npm run lint` pass cleanly with Next.js 16.5 `cacheComponents: true`.

### Phase 1 — Database Schema & Neon Auth
- Configure Drizzle ORM (`drizzle.config.ts`, `db/index.ts`, `db/schema.ts`) and generate/apply initial migration to Neon.
- Set up Neon Auth (`lib/auth/server.ts`, `lib/auth/client.ts`, `app/api/auth/[...all]/route.ts`, `proxy.ts`).
- Build `lib/auth/guards.ts` (`getCurrentUser`, `requireUser`, `requireAdmin`) and CLI admin promotion script (`db/seed-admin.ts`).
- Build auth UI (`/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`) with `next` redirect support.

### Phase 2 — Entitlements & Polar Integration
- Implement pure `lib/entitlements.ts` access & CTA resolution engine.
- Build Polar SDK client (`lib/polar.ts`), `/api/polar/checkout`, `/api/polar/portal`, `/api/entitlements/status`, and `/checkout/success` polling UI.
- Implement idempotent `/api/webhooks/polar` handling `order.paid`, `order.refunded` (full vs. partial), `subscription.created/updated/canceled/revoked/uncanceled`, and immediate Monthly cancellation on Lifetime purchase.
- **Milestone Verification:** Write and pass Vitest unit & integration tests covering the entire entitlement matrix and Polar webhook edge cases.

### Phase 3 — ImageKit Media Pipeline
- Implement `lib/imagekit.ts`, `/api/admin/imagekit-auth`, `/api/media/sign-video` (with path-prefix & entitlement verification), `/api/media/download/[resourceId]`, and `/api/webhooks/imagekit`.
- Build reusable browser uploader component (progress bar, file size/MIME checks, direct upload to ImageKit, HLS encoding status).
- Build `<HlsVideoPlayer>` wrapping `@imagekit/video-player` with `signerFn`, resume timestamp seeking, and throttled progress callbacks.

### Phase 4 — Admin CMS & Users Directory
- Build `/admin` shell with server-enforced `requireAdmin()`.
- Implement `/admin/courses` list and `/admin/courses/[courseId]` editor: course CRUD, status transitions (`draft | published | archived`), hard-delete guard when orders exist, thumbnail & trailer upload, Polar Product ID linking + *"Sync price from Polar"*, and drag-and-drop Section/Lesson reordering (`@dnd-kit`) with atomic Drizzle transactions.
- Implement `/admin/courses/[courseId]/lessons/[lessonId]` editor: video upload + status indicator, GFM Markdown editor with live preview tab, free-preview toggle, and private file attachment / external link CRUD.
- Implement `/admin/users` read-only table with search (name/email), tier filters, expandable owned courses & subscription details, and Polar customer links.

### Phase 5 — Public Storefront & SEO
- Build `/` landing page (cached course catalog, creator positioning, 3-tier pricing section with ownership-aware CTAs).
- Build `/courses/[slug]` sales page (trailer player, description, full curriculum with free-preview vs. locked indicators, dynamic buy buttons).
- Implement `app/sitemap.ts`, `app/robots.ts`, dynamic `generateMetadata`, OG images, and `Course` JSON-LD.

### Phase 6 — Student Lesson Player, Progress & Account
- Build `/courses/[slug]/lessons/[lessonSlug]` (responsive player + curriculum sidebar/drawer, GFM renderer, downloadable attachments & links, prev/next navigation, paywall card for locked lessons, logged-out free-preview support).
- Build `/api/progress` and manual completion toggle Server Action.
- Build `/dashboard` ("Continue Watching", "My Courses", % progress bars, empty states).
- Build `/account` (display name update, password change, "Manage Billing" Polar Portal button, and confirmed self-serve account deletion with automatic active subscription cancellation).

### Phase 7 — E2E Testing, Hardening & Launch Readiness
- Implement Playwright E2E test suite (`tests/e2e/`) covering:
  1. Visitor watching a free preview lesson logged out, hitting paywall on locked lesson, signing up, and starting checkout.
  2. Webhook-driven entitlement unlock (single course, monthly, lifetime, monthly→lifetime upgrade, cancel-at-period-end, full refund vs. partial refund).
  3. Lesson video resume & 90% / manual completion updating dashboard progress.
  4. Admin course/section/lesson CRUD, drag-and-drop reorder, draft/publish visibility, and non-admin `403/404` enforcement.
- Security & performance pass: verify unsigned private ImageKit URLs return `403`, verify `noindex` headers/meta on private routes, verify Sentry captures a test server & client error, and verify production Resend SMTP password reset end-to-end.

---

## 12. Verification & Testing Strategy

### Automated Tests
1. **Vitest Unit & Integration Suite (`npm test`):**
   - `canAccessLesson` and `getCoursePurchaseOptions` across all combinations of role, preview flag, active/expired monthly, canceled-at-period-end monthly, lifetime, single course, and refunded entitlements.
   - Polar webhook processor tests (mocked Polar SDK + test DB / transactions): duplicate delivery idempotency, out-of-order events, full vs. partial refund, Monthly → Lifetime immediate cancellation + retry on Polar API error.
   - ImageKit signing URL validation (rejecting paths outside `lesson.videoPath`).
2. **Playwright E2E Suite (`npm run test:e2e`):**
   - Public catalog, course sales page, free preview playback, paywall gating.
   - Admin CRUD, drag-and-drop reorder, draft vs. published visibility, access control.
   - Student dashboard, progress persistence, account settings & deletion guardrails.

### Pre-Launch Manual Verification Checklist
- [ ] Real Polar Sandbox checkout for Single Course, Monthly, and Lifetime → confirm webhook unlocks access via `/checkout/success` polling.
- [ ] Upgrade Monthly → Lifetime in Polar Sandbox → confirm Monthly subscription is immediately cancelled in Polar dashboard.
- [ ] Trigger full refund and partial refund in Polar Sandbox → confirm full revokes only that entitlement and partial preserves access.
- [ ] Attempt to load a paid lesson's raw ImageKit URL without signature → confirm `403 Forbidden`.
- [ ] Confirm password reset email delivers from your verified Resend domain in production Neon Console.
- [ ] Confirm Sentry receives errors from both server routes and client boundaries.

---

## 13. Assumptions & Open Risks

### Assumptions
1. **Email verification:** Email/Password sign-up does not block immediate browsing or checkout (Google OAuth is pre-verified); Neon Auth + Resend SMTP powers password reset emails.
2. **Signed URL TTLs & rate limits:** HLS segment/manifest signed URLs expire in 5 minutes (refreshed transparently by `signerFn`); private attachment links expire in 2 minutes; signing and checkout endpoints include basic rate limiting.
3. **Upload caps:** Browser uploads cap videos at 2 GB, attachments at 100 MB, and thumbnails at 10 MB (aligned with ImageKit limits).
4. **Slug stability:** Slugs auto-generate from titles and are freely editable in Draft; changes after Publish are discouraged/warned to protect SEO and bookmarks.
5. **Indexing policy:** Only `/` and published `/courses/[slug]` are indexed; lesson pages, auth, dashboard, account, and admin routes carry `noindex`.
6. **Markdown scope:** Standard sanitized GitHub Flavored Markdown (headings, tables, lists, links, inline images, standard fenced code blocks) without custom callout/embed plugins in v1.
7. **Account deletion & re-signup:** Deleting an account removes PII and deletes the Neon Auth user while nulling `entitlements.userId` for accounting; re-registering with the same email later starts fresh.
8. **CI:** Vitest + Playwright run locally via npm scripts (`npm test`, `npm run test:e2e`); GitHub Actions can be layered on later without restructuring.
9. **Brand copy:** Platform name, creator bio, and hero copy live in `config/site.ts` with clean defaults for easy editing.

### Open Risks to Watch During Implementation
1. **ImageKit HLS + Signed URLs + Plan Limits:** Pre-encoding HLS renditions (`360p–1080p`) uses ImageKit video processing units and completes asynchronously. We must verify ImageKit's private-file settings so raw `.mp4` URLs are blocked, test `@imagekit/video-player` + `signerFn` compatibility under React 19.3 / Next.js 16.5, and surface `processing | ready | failed` cleanly in Admin.
2. **Next.js 16.5.3 + `@neondatabase/auth` SDK Integration:** Verify the exact `@neondatabase/auth` package version's compatibility with Next.js 16.5 `proxy.ts` and `cacheComponents: true` (ensuring `auth.getSession()` always runs inside `<Suspense>`).
3. **Polar Webhook Ordering & Transient Cancellation Failures:** Returning `500` on failed Polar subscription cancellation during Lifetime upgrade guarantees Polar retries, paired with Sentry alerting and idempotent `webhook_events` tracking.
4. **Price Drift Between Polar and Local DB:** Editing a product price in Polar without updating the course record would show stale SSR pricing until checkout; mitigated by the one-click *"Sync price from Polar"* button in the Admin course editor.
5. **Resend Domain DNS Setup:** Production password resets require SPF/DKIM DNS verification in Resend before switching Neon Console off its default testing sender.
