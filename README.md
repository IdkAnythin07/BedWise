# BedWise

AI-assisted hospital bed allocation decision-support prototype (not for clinical use).

## Prerequisites

- Node.js 20+ (tested on Node 26)
- npm 10+

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the example environment file:

   ```bash
   cp .env.example .env.local
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build for production
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm test` — Run unit tests with Vitest
