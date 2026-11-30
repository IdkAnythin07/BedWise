# Supabase Database Setup

BedWise uses PostgreSQL on Supabase for multi-tenant demo workspaces while keeping `src/data/demo` as the single source of truth for fictional sample data.

> **Never store real patient data or PII.** All records are pseudonymous (`DP-XXXX`) fictional demo data.

---

## 1. Create a Supabase Project

1. Sign in at [supabase.com](https://supabase.com) and create a new project.
2. Wait for the database to finish provisioning.

---

## 2. Apply the Initial Migration

Migration file: [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql)

### Option A: Supabase SQL Editor
1. Open **SQL Editor → New query** in your Supabase project dashboard.
2. Paste the contents of `supabase/migrations/0001_init.sql` and run it.

### Option B: Supabase CLI
```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

The migration is non-destructive (`IF NOT EXISTS`, `CREATE OR REPLACE`) and configures:
- Composite-keyed tenant tables (`workspaces`, `departments`, `beds`, `patients`, `allocations`, `activity_events`)
- Partial unique indexes preventing double-booking of active beds or patients
- Transactional RPCs (`create_workspace`, `reset_workspace`, `allocate_bed`, `release_bed`) with `SELECT ... FOR UPDATE` row locking
- Row Level Security enabled on every table with access granted exclusively to `service_role`

---

## 3. Configure Environment Variables

Add your server-only Supabase credentials to `.env.local` (never prefix with `NEXT_PUBLIC_`, and ensure `.env.local` stays gitignored):

```bash
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SECRET_KEY=sb_secret_your_secret_key
```

Use the **new `sb_secret_...` API key** from **Project Settings → API Keys** (not the legacy `service_role` JWT).

Optional fallback flag (defaults to `true`):
```bash
ALLOW_DEMO_FALLBACK=true
```
When `NEXT_PUBLIC_DATA_SOURCE=live`, if `/api/health` reports Supabase is unreachable and `ALLOW_DEMO_FALLBACK` is `true`, the app switches to browser `demoProvider` for the session and displays `"Live database unreachable. Showing browser demo data."`

---

## 4. Deploying on Vercel (Live Mode)

1. In **Vercel → Project Settings → Environment Variables**, add:
   - `SUPABASE_URL` (server-only, **never** `NEXT_PUBLIC_`)
   - `SUPABASE_SECRET_KEY` (server-only `sb_secret_...`, **never** `NEXT_PUBLIC_`)
   - `ALLOW_DEMO_FALLBACK=true`
   - `NEXT_PUBLIC_DATA_SOURCE=live` (when switching from `demo` to `live`, trigger a **redeploy** because `NEXT_PUBLIC_*` vars are inlined at build time).

> **Free-tier pause notice:** Free Supabase projects automatically pause after ~7 days of inactivity, causing `/api/health` to return `503`. Open your Supabase dashboard and click **Restore / Resume project** to bring it back online.

> **Compliance notice:** BedWise is a decision-support prototype using pseudonymous sample data only. **Not for real patient data** without a full security, privacy, and healthcare compliance review (HIPAA/GDPR/local regulations).

---

## 4. Seed & Verify the Template Workspace

1. Preview the seed without writing:
   ```bash
   npm run db:seed -- --dry-run
   ```
2. Seed the `template` workspace from `src/data/demo`:
   ```bash
   npm run db:seed
   ```
   *(Pass `--reset` to clear and re-seed only `template` rows.)*
3. Verify table counts and IDs match `src/data/demo`:
   ```bash
   npm run db:verify
   ```
4. Run the end-to-end throwaway-workspace smoke test (`create_workspace` → `allocate_bed` → `bed_unavailable` check → `release_bed` → `reset_workspace` → cleanup):
   ```bash
   npm run db:smoke
   ```
