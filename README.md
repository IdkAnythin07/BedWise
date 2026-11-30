# BedWise

AI-assisted hospital bed allocation decision-support prototype.

> **Not for clinical use.** BedWise is a decision-support prototype using fictional, pseudonymous sample data (`DP-1001`–`DP-1030`). Every bed recommendation is explained in plain English, staff verify and confirm all assignments, and nothing is ever auto-assigned.

## Features

- **Capacity Dashboard (`/dashboard`):** Live-updating KPIs, department occupancy (bars + table toggle), priority-ordered pending admissions, derived operational alerts, and recent allocation activity.
- **Beds Inventory (`/beds`):** Table (cards on mobile) and ward-grouped grid views, URL-synced filters, and a detail drawer for releasing or marking beds available.
- **Patients Queue (`/patients`):** Priority- and wait-ordered queue, URL-synced filters, detail drawer, and a `"New admission request"` form with optional AI note extraction.
- **Bed Allocation Workflow (`/allocate`):** Step-by-step matching with hard-constraint checks, weighted scoring (`0–100`), `"Why this bed?"` factor breakdown, `NoMatch` handling, safety checklist confirmation, optional 10-second Undo, and optional Gemini plain-language explanations.
- **Demo Auth & System States:** Signed HTTP-only demo session (`/login`), maintenance mode (`/maintenance`), custom `404` / `error` / `loading` states, and a dev-only `/styleguide`.
- **Theming ("Midnight Orchid" Dark Default + Light Mode):** Powered by `next-themes` (`defaultTheme="dark"`, `enableSystem={false}`) and CSS custom properties in `src/app/globals.css`. Components use semantic tokens only (`--surface-*`, `--ink-*`, `--border-*`, `--status-*`) verified for WCAG AA contrast.

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Framework & Runtime** | Next.js `16.4.6` (App Router, Turbopack, `src/proxy.ts`), React `19.3.0`, TypeScript `^5` (strict mode) |
| **Styling & Typography** | Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`, `@theme inline`), `next-themes` (`defaultTheme="dark"`), `next/font/google` (`Figtree`, `JetBrains Mono`), `clsx`, `tailwind-merge` |
| **Accessible UI & Icons** | Radix UI (`@radix-ui/react-dialog`, `@radix-ui/react-tabs`, `@radix-ui/react-tooltip`), Sonner `^2.0.8`, Lucide React `^1.83.0` |
| **AI & Schema Validation** | Official Google Gen AI SDK (`@google/genai` `^3.6.1`, `gemini-3.5-flash-lite`), Zod `^4.6.7` |
| **Auth & Security** | Web Crypto API (`HMAC-SHA256` signed HTTP-only cookies), Next.js Server Actions, `next.config.ts` security & `noindex` headers |
| **Testing & Quality** | Vitest `^5.1.2`, ESLint `^9` (`eslint-config-next` `16.4.6`), TypeScript `tsc --noEmit` |
| **Deployment** | Vercel (serverless-compatible client `sessionStorage` demo store + stateless `/api/*` adapters) |

For a deeper architectural breakdown of why each technology was chosen and how it is wired in BedWise, see [TECHNOLOGIES.md](TECHNOLOGIES.md).

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Variables in `.env.example`:

| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_DATA_SOURCE` | `demo` | `demo` (default, browser `sessionStorage`) or `live` (optional Supabase `/api/*` backend) |
| `ALLOW_DEMO_FALLBACK` | `true` | In `live` mode, fall back to browser demo data with a visible banner if Supabase is unreachable |
| `SUPABASE_URL` | `—` | Optional server-only Supabase project URL (for `live` mode) |
| `SUPABASE_SECRET_KEY` | `—` | Optional server-only `sb_secret_...` key (never `NEXT_PUBLIC_`) |
| `MAINTENANCE_MODE` | `false` | Set `true` to redirect all routes to `/maintenance` |
| `DEMO_SESSION_SECRET` | `change-me` | Server-only HMAC secret for signing the HTTP-only demo session cookie |
| `GEMINI_ENABLED` | `false` | Server-only flag to enable Gemini explanations and note parsing |
| `GEMINI_API_KEY` | `change-me` | Server-only Google AI Studio API key (never exposed to the client) |

### 3. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign in on `/login` using the demo credentials shown on the page (`nurse@bedwise.demo` / `bedwise-demo`).

### 4. Scripts

- `npm run dev` — Start the Next.js development server
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run TypeScript (`tsc --noEmit`)
- `npm test` — Run Vitest unit tests
- `npm run build` — Build the production bundle
- `npm run start` — Start the production server

## Project Structure

```text
src/
├── app/
│   ├── (auth)/login/         # Staff demo login
│   ├── (app)/
│   │   ├── dashboard/        # Capacity overview
│   │   ├── beds/             # Bed inventory & ward grid
│   │   ├── patients/         # Pseudonymous patient queue
│   │   └── allocate/         # Bed matching & confirmation
│   ├── maintenance/          # Maintenance mode page
│   ├── styleguide/           # Dev-only design system showcase
│   └── api/                  # REST & AI endpoints
├── components/               # UI primitives, layout shell, feature views
├── lib/
│   ├── allocation/           # Pure, unit-tested scoring & queue engine
│   ├── ai/                   # Server-only Gemini client, Zod schemas, fallback
│   ├── auth/                 # AuthProvider interface & signed demo session
│   ├── data/                 # DataProvider interface, demo/live adapters, hooks
│   ├── motion/               # Reduced-motion-aware helpers
│   ├── theme/                # WCAG contrast test suite
│   └── utils/                # cn() & URL-synced useFilters() hook
├── types/                    # Shared domain types
└── data/demo/                # Deterministic fictional seed dataset
docs/
├── ALLOCATION.md             # Plain-language allocation rules & weights
└── INTEGRATION.md            # Live REST / FHIR / SSE integration guide
```

## How Allocation Works

See [docs/ALLOCATION.md](docs/ALLOCATION.md) for the complete plain-language breakdown of hard constraints, the 100-point weighted scoring model, `NoMatch` handling, and queue ordering.

## Connecting Live Data

See [docs/INTEGRATION.md](docs/INTEGRATION.md) for the `DataProvider` architecture, `/api/*` endpoint schemas, and where to plug in REST, HL7 FHIR/ADT feeds, or WebSockets/SSE.

## Accessibility Notes

- **Contrast & Typography:** "Midnight Orchid" dark default (`#150F26` / `#1E1535` / `#281D45`) and light mode (`#FCF9FE` / `#FFFFFF`) with WCAG AA text/background pairings verified in `src/lib/theme/contrast.test.ts`, `16px` base Figtree body text, and `tabular-nums` for metrics and IDs.
- **Status & Focus:** Status badges always pair an icon with text; all interactive controls have visible `:focus-visible` rings, real `<label>` elements, and `44px` minimum mobile touch targets.
- **Motion & Live Regions:** Animations are `150–300ms` (`opacity` / `transform` only) and disabled under `prefers-reduced-motion: reduce`; `aria-live="polite"` is reserved for meaningful updates.

## Deploying to Vercel

1. Push the repository to GitHub/GitLab/Bitbucket and import it into Vercel.
2. Set the **Root Directory** to the project folder (where `package.json` lives).
3. Add environment variables in **Project Settings → Environment Variables** (`NEXT_PUBLIC_DATA_SOURCE=demo`, `MAINTENANCE_MODE=false`, a strong random `DEMO_SESSION_SECRET`, and optionally `GEMINI_ENABLED` + `GEMINI_API_KEY`).
4. Deploy with the default Next.js build settings (`npm run build`).

## Known Limitations

- **Demo persistence:** In `demo` mode, mutations (`allocate`, `release`, `addPatient`) are stored in browser `sessionStorage` and reset via `"Reset demo data"` or when the tab closes.
- **Stateless API routes:** `/api/beds`, `/api/patients`, and `/api/allocations` return seed/echo payloads in demo mode because serverless functions do not share memory; connect a database or EHR backend for persistent multi-user state.
- **No real clinical or SSO integration:** Demo authentication uses a single non-production account behind `AuthProvider`.
