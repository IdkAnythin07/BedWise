# BedWise Technology Stack — Deep Dive

This document explains every technology in BedWise, why it was chosen, its exact version, and where it lives in the codebase.

---

## 1. Core Framework & Language

### Next.js `16.4.6` (App Router + Turbopack)
- **Role:** Full-stack React framework handling routing, Server Components, Server Actions, API Route Handlers, and edge/node request interception.
- **How it is used in BedWise:**
  - **Route Groups:** `src/app/(auth)/login` for unauthenticated sign-in and `src/app/(app)/{dashboard,beds,patients,allocate}` for the authenticated staff workspace.
  - **Proxy Convention (`src/proxy.ts`):** Next.js 16 replaces `middleware.ts` with `proxy.ts`. BedWise uses `src/proxy.ts` to enforce `MAINTENANCE_MODE=true` redirects to `/maintenance` and protect `(app)` routes using the signed session cookie.
  - **Page Transitions & System States:** `src/app/template.tsx` provides a `180ms` fade/slide enter transition; `loading.tsx`, `not-found.tsx`, and `error.tsx` handle async, 404, and runtime error states.
  - **Fonts (`next/font/google`):** `src/app/layout.tsx` self-hosts `Figtree` (humanist sans, 16px base) and `JetBrains_Mono` (pseudonymous IDs and tabular metrics) at build time with zero layout shift.
  - **Security & Indexing (`next.config.ts`):** Sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and `X-Robots-Tag: noindex, nofollow`.

### React `19.3.0`
- **Role:** UI rendering library for both Server and Client Components.
- **How it is used in BedWise:**
  - `useActionState` in `src/components/auth/login-form.tsx` binds directly to the `loginAction` Server Action for progressive, pending-aware form submission.
  - `Suspense` boundaries wrap URL-param-dependent views (`/beds`, `/patients`, `/allocate`, `/login`).

### TypeScript `^5` (`strict: true`)
- **Role:** End-to-end static type safety across domain models, scoring logic, API payloads, and UI props.
- **How it is used in BedWise:**
  - `src/types/domain.ts` defines canonical domain types (`Bed`, `Patient`, `Department`, `CareRequirement`, `Priority`, `IsolationType`, `Recommendation`, `ScoreFactor`, `Allocation`, `Alert`, `ActivityEvent`).
  - Verified with `npm run typecheck` (`tsc --noEmit`).

---

## 2. Styling & Design System

### Tailwind CSS `4.3.3` + `@tailwindcss/turbopack`
- **Role:** Utility-first CSS engine configured via CSS-first `@theme inline` and `@custom-variant dark (&:where(.dark, .dark *))` in `src/app/globals.css`.
- **How it is used in BedWise:**
  - **Design Tokens:** Light theme (`#433878`, `#7E60BF`, `#E4B1F0`, `#FFE1FF`) and **"Midnight Orchid" dark default** (`#150F26`, `#1E1535`, `#281D45`, `#100B1D`, `#FFE1FF`, `#F1DDF7`, `#E4B1F0`) define every surface, ink, border, focus ring, and semantic status token (`available`, `occupied`, `cleaning`, `reserved`, `warning`, `critical`, `success`, `info`) as plain hex CSS custom properties—no `dark:` utility classes in components.
  - **Accessibility Rules in CSS:** Global `:focus-visible` outline (`2px solid var(--focus-ring)` with `2px` offset), `.tabular-data` (`font-variant-numeric: tabular-nums`), `color-scheme` per theme, and `@media (prefers-reduced-motion: reduce)` disabling animations/transitions globally.

### `next-themes` `^0.4.6`
- **Role:** Hydration-safe theme management (`attribute="class"`, `defaultTheme="dark"`, `enableSystem={false}`, `disableTransitionOnChange`) mounted in `src/components/theme/theme-provider.tsx`, which also syncs `<meta name="theme-color">`.
- **Theme Switcher (`ThemeToggle`):** `src/components/ui/theme-toggle.tsx` renders an accessible `<button>` (`44px` target, `"Switch to light theme"` / `"Switch to dark theme"`, Radix tooltip) in the top bar and standalone pages (`/login`, `/maintenance`, `404`, `error`, `/styleguide`).

### `clsx` `^2.1.1` & `tailwind-merge` `^3.7.1`
- **Role:** Conditional class composition and conflict-free Tailwind class merging via `cn()` in `src/lib/utils/cn.ts`.

---

## 3. Accessible UI Primitives & Icons

### Radix UI (`@radix-ui/react-dialog` `^1.3.1`, `@radix-ui/react-tabs` `^1.2.1`, `@radix-ui/react-tooltip` `^1.4.1`)
- **Role:** Unstyled, WAI-ARIA-compliant headless primitives handling focus trapping, keyboard navigation, Escape handling, and screen-reader attributes.
- **How it is used in BedWise:**
  - `src/components/ui/dialog.tsx`: Modal confirmation and `"New admission request"` dialog.
  - `src/components/ui/sheet.tsx`: Slide-over detail drawers (`BedDetailDrawer`, `PatientDetailDrawer`, and mobile navigation drawer) built on Radix Dialog.
  - `src/components/ui/tabs.tsx`: Accessible tablists (`Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`).
  - `src/components/ui/tooltip.tsx`: Keyboard- and hover-accessible tooltips with `TooltipProvider` mounted in `RootLayout`.

### Sonner `^2.0.8`
- **Role:** Accessible toast notifications (`aria-live` announcements) wrapped in `src/components/ui/toaster.tsx`.
- **How it is used in BedWise:** Confirms allocations (with a 10-second `"Undo"` action), new admission requests, bed status updates, demo resets, and the demo newsletter form.

### Lucide React `^1.83.0`
- **Role:** Crisp, consistent SVG icon library.
- **How it is used in BedWise:** Paired with text inside every status and priority `Badge` (`src/components/ui/badge.tsx`) so status is never communicated by colour alone, avoiding generic medical clichés (no red crosses or stethoscopes).

---

## 4. Data Architecture & State

### `DataProvider` Abstraction (`src/lib/data/`)
- **Role:** Decouples UI hooks from the underlying storage/transport layer (`NEXT_PUBLIC_DATA_SOURCE=demo|live`).
- **Demo Mode (`demoProvider`):** Stores the ~120-bed / 8-department / 30-patient dataset in a client store persisted to `sessionStorage` (`bedwise.demo.state.v1`) so mutations survive route changes on stateless serverless hosts like Vercel.
- **Live Mode (`liveProvider`):** Calls `/api/*` endpoints (`GET/PATCH /api/beds`, `GET/POST /api/patients`, `GET /api/alerts`, `GET /api/activity`, `GET/POST /api/allocations`, `GET /api/recommendations`) documented in [docs/INTEGRATION.md](docs/INTEGRATION.md).
- **URL-Synced Filters (`useFilters`):** `src/lib/utils/use-filters.ts` synchronizes `/beds` and `/patients` search, filter, and sort state with Next.js `searchParams`.

---

## 5. Authentication & Session Security

### Web Crypto API (`crypto.subtle` HMAC-SHA256)
- **Role:** Zero-dependency cryptographic signing and verification that runs identically in Node.js Server Actions and Next.js Proxy/Edge runtimes.
- **How it is used in BedWise:**
  - `src/lib/auth/session.ts` signs and verifies the `bedwise_demo_session` HTTP-only cookie using `DEMO_SESSION_SECRET`.
  - `src/lib/auth/provider.ts` defines the `AuthProvider` interface so `demoAuthProvider` can be swapped for OIDC/SAML or Auth.js later.

---

## 6. AI Assistance & Schema Validation

### Official Google Gen AI SDK (`@google/genai` `^3.6.1`)
- **Role:** Server-side-only integration with `gemini-3.5-flash-lite` for optional plain-language explanations and structured note extraction.
- **Guardrails in `src/lib/ai/gemini.ts`:**
  - `GEMINI_API_KEY` and `GEMINI_ENABLED` are read exclusively on the server; routes `/api/ai/explain` and `/api/ai/parse-note` require a valid demo session cookie.
  - `10s` request timeout and automatic deterministic template fallback (`src/lib/ai/fallback.ts`) when Gemini is disabled, slow, or fails.
  - Gemini never ranks, decides, or assigns beds.

### Zod `^4.6.7`
- **Role:** Runtime schema validation and enum sanitization.
- **How it is used in BedWise:** `src/lib/ai/schemas.ts` validates request payloads (including the 2,000-character note cap) and filters structured AI outputs strictly to `ALLOWED_DEPARTMENT_IDS`, `ALLOWED_CARE_REQUIREMENTS`, `ALLOWED_ISOLATION_TYPES`, and `ALLOWED_AGE_GROUPS`, discarding anything outside the enums and never extracting priority.

---

## 7. Testing, Linting & Quality

### Vitest `^5.1.2`
- **Role:** Fast TypeScript-native unit test runner configured in `vitest.config.mts`.
- **Test Suites (7 files, 24 tests):**
  - `src/lib/allocation/engine.test.ts` — hard constraints, weighted score summation, urgency ranking, `NoMatch`, determinism, and queue sorting.
  - `src/lib/data/demo-provider.test.ts` — seed invariants, edge cases, allocation/release, and demo reset.
  - `src/lib/auth/session.test.ts` — HMAC session signing and tamper rejection.
  - `src/lib/auth/demo-auth.test.ts` — demo credential validation and error handling.
  - `src/lib/ai/ai.test.ts` — Zod validation, enum filtering (`departmentId`, `requiredCare`, `isolation`, `ageGroup`), and offline fallback explainer.
  - `src/lib/theme/contrast.test.ts` — automated WCAG AA contrast checks (`>= 4.5:1` text, `>= 3.0:1` UI/icons) for both light and dark tokens.
  - `src/components/dashboard/time-format.test.ts` — relative timestamp and wait-duration formatting.

### ESLint `^9` (`eslint-config-next` `16.4.6`)
- **Role:** Enforces Next.js Core Web Vitals, React Hooks rules, and TypeScript lint rules via `eslint.config.mjs`.
