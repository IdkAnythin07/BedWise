# PROJECT BRIEF — BedWise (working name): AI-assisted hospital bed allocation

## Purpose
A web app that helps hospital staff match patients to the most suitable available bed using priority, department, care requirements and real-time availability. It is decision support only: it explains every suggestion, staff verify and confirm, and nothing is ever auto-assigned. Not for clinical use.

## Stack
Next.js (App Router, latest stable) + React + TypeScript + Tailwind CSS, deployed on Vercel. Next.js only, no Vite.

## Visual direction
Calm, reassuring, trustworthy; not a generic medical template (no red crosses, stethoscopes or clinical-blue clichés). Palette: #433878 (primary/text), #7E60BF (accent), #E4B1F0 (soft highlight), #FFE1FF (page tint). Add neutral and status colours (available, occupied, cleaning/reserved, warning, critical), always paired with an icon and text. WCAG AA minimum, 16px+ body text, legible typeface.

## Data and privacy
All data is fictional sample data, labelled "Sample data" in the UI. Pseudonymous patient IDs only (e.g. DP-1042); no real names, no photos of people. No analytics or tracking; noindex.

## Architecture rules
- All data goes through a DataProvider interface (demo mode in browser `sessionStorage` is the default and fallback; optional Supabase backend via `NEXT_PUBLIC_DATA_SOURCE=live`).
- Allocation logic = pure, unit-tested functions in src/lib/allocation; every recommendation carries plain-English reasons.
- Small, reusable, typed components; concise comments; no dead code.

## UX rules
Loading, empty, error and success states everywhere. Keyboard-accessible, visible focus, labelled inputs, aria-live for updates, responsive 360–1440px. Motion is subtle (150–300ms, opacity/transform only) and disabled under prefers-reduced-motion.

## Images
Never generate or fabricate imagery. Use simple code-drawn UI graphics only (e.g. a pulse line). Provide <ImageSlot> placeholders (alt text + credit) on login, 404, maintenance and empty states for real licensed images I will add. No imagery on dashboard, beds, patients or allocation screens.

## Microcopy (use exactly)
Loading: "Taking your pulse..." | Login heading: "Welcome back, patient zero!" | 404: "Looks like this page has flatlined." | Success: "You're in tip-top condition!" | Submit button: "Prescribe Me!" | Search placeholder: "Diagnose your curiosity..." | Newsletter: "A healthy dose of updates." | Logout: "Time for a little bed rest." | Empty results: "No symptoms of data found." | Maintenance: "We're performing digital surgery."
Keep playful copy on low-stakes surfaces; any button that changes a bed assignment is accompanied by a plain-language summary of what will happen.

## Project structure
```text
src/
├── app/
│   ├── (auth)/login/        # Staff login route
│   ├── (app)/
│   │   ├── dashboard/       # Overview & capacity summary
│   │   ├── beds/            # Bed inventory & status
│   │   ├── patients/        # Pseudonymous patient queue
│   │   └── allocate/        # Bed matching & confirmation
│   ├── maintenance/         # Maintenance mode page
│   └── api/
│       ├── beds/            # Beds API endpoints
│       ├── patients/        # Patients API endpoints
│       ├── recommendations/ # Allocation recommendations API
│       └── allocations/     # Assignment confirmation API
├── components/
│   ├── ui/                  # Reusable primitive UI components
│   ├── layout/              # App shell, navigation, banners
│   ├── dashboard/           # Dashboard widgets
│   ├── beds/                # Bed list & status cards
│   ├── patients/            # Patient queue & detail views
│   └── allocation/          # Recommendation & confirmation UI
├── lib/
│   ├── allocation/          # Pure, unit-tested matching logic
│   ├── data/                # DataProvider interface & adapters
│   ├── motion/              # Reduced-motion-aware helpers
│   └── utils/               # Shared formatting & utility helpers
├── types/                   # Shared TypeScript domain types
└── data/
    └── demo/                # Fictional sample dataset
docs/                        # Project documentation
```

## Theming
- **Dark theme ("Midnight Orchid") is the default**; light theme is available via the `ThemeToggle` button in the top bar (and corner of standalone pages).
- **Style with semantic tokens only** (`bg-surface-*`, `text-ink-*`, `border-border-*`, `bg-brand-*`, and status tokens in `src/app/globals.css`). Never use hard-coded hex/rgb colours or `dark:` utility classes in components.
- All colour tokens are verified for WCAG AA contrast (`>= 4.5:1` text, `>= 3.0:1` UI/icons) in `src/lib/theme/contrast.test.ts`.
