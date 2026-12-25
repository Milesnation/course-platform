# Design System — Obsidian Horizon

> Living visual language and UI contract for the entire course platform: Landing Page, Course Sales Pages, Lesson Player, Student Dashboard, Account Settings, and Admin Studio.
>
> **Visual Reference:** `design/landing-page-ref.png`
> **Implementation Source of Truth:** `app/globals.css` (CSS custom properties + Tailwind v4 `@theme inline`) and `components/ui/*` (Shadcn-compatible primitives).

---

## 1. Visual Thesis & Mood

**Obsidian Horizon** pairs a deep midnight-indigo atmosphere with precision optical light. Surfaces sit on layered obsidian navy rather than flat black, separated by crisp translucent periwinkle hairlines (`1px`) and anchored by a single luminous ice-periwinkle accent (`#84A9FF`).

- **Dark-first by default** (`defaultTheme="dark"` via `next-themes`) so the storefront and video lesson player immediately match the calm, cinema-grade obsidian environment.
- **Full Light Mode companion** (`Daylight Alabaster`) toggled from the header so students reading long Markdown lessons in bright daylight get equal contrast and clarity.
- **Surface Modes across the Platform:**
  - **Marketing (`/` & `/courses/[slug]`):** Atmospheric eclipse light, bold tight-tracked display headlines, spacious editorial pacing, luminous primary CTAs.
  - **Learning (`/courses/[slug]/lessons/[lessonSlug]` & `/dashboard`):** Quiet obsidian chrome so video playback, code blocks, and Markdown prose hold complete focus; ambient glows recede.
  - **Admin (`/admin/*`):** Crisp high-density tables, unambiguous status badges, subtle borders, zero decorative bloom.

---

## 2. Color System (Semantic Tokens)

All components **must** consume semantic Tailwind tokens (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, etc.) defined in `app/globals.css`. Never hardcode raw hex values in page/feature components.

| Semantic Token | Dark (`Obsidian Horizon` — Default) | Light (`Daylight Alabaster`) | Role |
| --- | --- | --- | --- |
| `--background` | `#040714` | `#f7f9ff` | Root canvas |
| `--foreground` | `#f1f5ff` | `#090f24` | Primary text (≥16:1 contrast) |
| `--card` | `#090f24` | `#ffffff` | Course cards, pricing cards, player panes, modals |
| `--card-elevated` | `#0d1532` | `#f1f5ff` | Hover surfaces, active curriculum row, nested controls |
| `--popover` | `#0c132d` | `#ffffff` | Dropdowns, menus, tooltips |
| `--primary` | `#84a9ff` | `#2f5cf2` | Luminous periwinkle/sapphire focal accent, active states, progress bars |
| `--primary-foreground` | `#050a1a` | `#ffffff` | Text on `--primary` |
| `--secondary` | `#101936` | `#edf2ff` | Translucent glass surfaces & secondary controls |
| `--secondary-foreground` | `#e2ebff` | `#13204a` | Text on secondary surfaces |
| `--muted` | `#0e1630` | `#eef2fb` | Subtle fills, skeleton blocks, input wells |
| `--muted-foreground` | `#93a3c8` | `#4d5c82` | Secondary copy, metadata, timestamps (≥5.5:1 on card) |
| `--border` | `rgba(148, 178, 255, 0.14)` | `rgba(15, 29, 77, 0.11)` | Default `1px` surface hairline |
| `--border-strong` | `rgba(156, 188, 255, 0.28)` | `rgba(47, 92, 242, 0.26)` | Hover borders, glass buttons, featured plan border |
| `--ring` | `#84a9ff` | `#2f5cf2` | Keyboard focus ring (`focus-visible`) |
| `--success` | `#34d399` | `#059669` | Completed lessons, active subscription, ready video |
| `--warning` | `#fbbf24` | `#d97706` | Video processing, canceling at period end, draft status |
| `--destructive` | `#f87171` | `#dc2626` | Errors, revoked/refunded state, account deletion |

### Signature Surfaces & Gradients (Utility Classes in `app/globals.css`)
- **`.btn-luminous`**: Ice-white to periwinkle vertical gradient (`#ffffff → #d9e6ff → #a8c4ff`) with `#050a1a` ink, crisp top inner specular highlight, and a subtle downward offset glow. Reserved strictly for the single primary conversion action per section (e.g., Hero CTA, Featured Lifetime Plan CTA).
- **`.btn-glass`**: Deep translucent indigo glass (`rgba(16, 25, 54, 0.62)` + `backdrop-blur-md`) with `1px` `--border-strong`. Used for secondary hero & sales actions (`Watch Free Preview`, `View Curriculum`).
- **`.surface-panel`**: Elevated dark card (`--card`) with subtle top inner sheen and `1px` `--border`. Used for the hero product showcase window, pricing cards, course cards, and dashboard panels.
- **`.text-horizon-emphasis`**: Solid luminous periwinkle/sapphire accent (`#8fb3ff` in dark, `#2f5cf2` in light) reserved exclusively for the hero headline focal phrase so contrast stays crisp on both themes.

---

## 3. Typography

- **Primary Sans (`--font-sans`):** `Plus Jakarta Sans` (400, 500, 600, 700) via `next/font/google` — geometric grotesque clarity with tight optical display tracking.
- **Monospace (`--font-mono`):** `Geist Mono` — used strictly for code blocks, video durations/timestamps (`14:22`), pricing numbers (`tabular-nums`), and admin IDs.

| Role | Classes | Notes |
| --- | --- | --- |
| **Hero Display (H1)** | `text-4xl sm:text-5xl lg:text-[4rem] font-semibold leading-[1.08] tracking-[-0.035em] text-balance` | Centered in hero; max 2–3 short lines |
| **Section Heading (H2)** | `text-2xl sm:text-3xl lg:text-[2.25rem] font-semibold leading-[1.15] tracking-[-0.03em] text-balance` | Generous top margin (`mt-0`), tight bottom margin (`mb-3`) |
| **Card / Panel Title (H3)** | `text-lg font-semibold leading-snug tracking-[-0.015em]` | Course titles, pricing plan names, section headers |
| **Body Lead** | `text-base sm:text-lg leading-relaxed text-muted-foreground max-w-xl` | Hero subtitle & section intros |
| **Body / Lesson Prose** | `text-[0.95rem] leading-7 text-foreground/90 max-w-[68ch]` | Markdown content & descriptions |
| **Metadata / Micro** | `text-xs font-medium text-muted-foreground tabular-nums` | Durations, lesson counts, timestamps |

---

## 4. Spacing, Layout & Radii

- **Container Widths:**
  - Marketing pages: `max-w-6xl mx-auto px-5 sm:px-8`
  - Lesson Player (two-pane): `max-w-[1440px] mx-auto` (main 16:9 video + prose column + `360px` desktop curriculum sidebar)
  - Auth & Account forms: `max-w-md` / `max-w-2xl`
- **Vertical Rhythm:** `py-20 sm:py-28` between major marketing sections; `gap-6` for card grids; `p-6 sm:p-7` inside cards. Never nest bordered cards inside bordered cards.
- **Border Radii:**
  - Buttons & Inputs: `rounded-xl` (`0.75rem`)
  - Pills & Header CTA: `rounded-full` (badges) / `rounded-xl` (top-right solid CTA)
  - Course & Pricing Cards: `rounded-2xl` (`1rem`)
  - Product Showcase Window: `rounded-2xl` (`1rem`) with outer subtle frame border

---

## 5. Reusable Primitives (`components/ui/*`)

| Component | File | Variants / Usage |
| --- | --- | --- |
| **Button** | `components/ui/button.tsx` | `luminous`, `solid`, `glass`, `default`, `secondary`, `outline`, `ghost`, `destructive`, `link`; sizes `sm`, `default`, `lg`, `icon` |
| **Card** | `components/ui/card.tsx` | `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` |
| **Badge** | `components/ui/badge.tsx` | `luminous` (hero pill), `preview` (free preview lesson), `locked` (paid lesson), `success` (completed / active), `warning` (processing / draft), `outline`, `secondary` |
| **Progress** | `components/ui/progress.tsx` | Course completion bar & video resume scrub indicator (`tabular-nums`) |
| **BrandMark** | `components/ui/brand-mark.tsx` | 4-point celestial star SVG emblem + uppercase tracked wordmark (`config/site.ts`) |
| **SpotlightCard** | `components/ui/spotlight-card.tsx` | 21st.dev-inspired pointer-following luminous radial sheen surface (zero re-renders via CSS vars) |
| **BorderBeam** | `components/ui/border-beam.tsx` | 21st.dev-inspired continuous luminous border sweep reserved strictly for featured conversion panels |
| **Testimonials** | `components/ui/unique-testimonial.tsx` | 21st.dev interactive editorial quote switcher with expanding developer avatar pills |
| **ThemeToggle** | `components/theme-toggle.tsx` | Accessible Light/Dark switch with `Sun` / `Moon` icons from `lucide-react` |

---

## 6. How This System Extends Across Platform Surfaces

1. **Course Sales Page (`/courses/[slug]`):**
   - Subtle top horizon glow (softer than landing hero) framing the course title, 16:9 trailer video player in a `.surface-panel` frame, and sticky ownership-aware purchase card on the right.
   - Full curriculum accordion/list using `1px` `--border` dividers (not nested cards) with `Badge variant="preview"` for free preview lessons and `Lock` icon + muted text for locked lessons.
2. **Lesson Player (`/courses/[slug]/lessons/[lessonSlug]`):**
   - Quiet `--background` shell with zero decorative hero blur.
   - Left column: 16:9 HLS video frame (`rounded-xl border border-border bg-black`), lesson title + manual `Mark Complete` button (`variant="outline"` → `success` state), Prev/Next bar, GFM Markdown (`prose dark:prose-invert`), and downloadable private attachments + external links list.
   - Right column (`360px` on desktop, slide-over drawer on mobile): Course progress bar (`Progress`) + section/lesson list with green checkmark (`--success`), active left highlight tint (`bg-primary/10`), and lock icon for gated lessons.
3. **Student Dashboard (`/dashboard`):**
   - Top *"Continue Watching"* horizontal highlight banner showing last watched lesson thumbnail, resume timestamp (`Resume at 08:42`), and direct play CTA.
   - *"My Courses"* grid reusing the exact `CourseCard` component enhanced with a bottom `Progress` bar and `% complete`.
4. **Admin Studio (`/admin/*`):**
   - High-clarity sidebar navigation (`Courses`, `Users`, `View Site`).
   - Status pills (`Draft` → `warning`, `Published` → `success`, `Archived` → `secondary`, `Encoding` → `luminous`).
   - Drag-and-drop section/lesson tree using `1px` bordered rows with subtle drag handles (`GripVertical`) and clean focus states.

---

## 7. Interaction, Motion & Accessibility Rules

- **Motion:** Subtle, purposeful transitions (`180ms–260ms cubic-bezier(0.22, 1, 0.36, 1)`) for button hovers, card elevation, and focus states. Honor `@media (prefers-reduced-motion: reduce)` globally in `app/globals.css`.
- **Keyboard Focus:** Every interactive element uses `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background`.
- **Browser Surfaces:** Custom text `::selection` tinted with `--primary`, smooth subtle scrollbars matching `--border`, and `tabular-nums` on all prices, progress percentages, and video durations.
- **Icons:** Strictly `lucide-react` (`strokeWidth={1.75}`) or the authored `BrandMark` SVG — never Unicode emojis as UI icons.
