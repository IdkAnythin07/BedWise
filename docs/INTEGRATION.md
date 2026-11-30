# BedWise Data Integration Guide

BedWise routes all reads, mutations, and live-update subscriptions through the `DataProvider` interface in `src/lib/data/provider.ts`.

## Switching Between Demo and Live Mode

Set `NEXT_PUBLIC_DATA_SOURCE` in `.env.local`:

- `demo` (default): Uses `demoProvider` (`src/lib/data/demo-provider.ts`), which seeds ~126 beds, 8 departments, ~30 pseudonymous patients, alerts, and recent activity into `sessionStorage` (`bedwise.demo.state.v1`). No network calls are made.
- `live`: Uses `liveProvider` (`src/lib/data/live-provider.ts`), which calls `/api/*` endpoints backed by Supabase per-session demo workspaces (see [docs/SUPABASE.md](SUPABASE.md)), or falls back to `demoProvider` with a visible banner if Supabase is unreachable and `ALLOW_DEMO_FALLBACK=true`.

> **Important:** BedWise is decision support only. All patient identifiers must remain pseudonymous (e.g. `DP-1042`) in client payloads.

## API Endpoints & Schemas

All domain types are defined in `src/types/domain.ts`.

| Method | Endpoint | Response / Payload |
| --- | --- | --- |
| `GET` | `/api/beds` | `{ beds: Bed[], departments: Department[] }` |
| `PATCH` | `/api/beds` | Body: `{ bedId: string, nextStatus?: "cleaning" \| "available", actor?: string }` → `{ ok: true, bedId, nextStatus, updatedAt }` |
| `GET` | `/api/patients` | `{ patients: Patient[] }` |
| `GET` | `/api/alerts` | `{ alerts: Alert[] }` |
| `GET` | `/api/activity` | `{ activity: ActivityEvent[] }` |
| `GET` | `/api/recommendations?patientId=DP-1002` | `{ recommendations: Recommendation[] }` |
| `GET` | `/api/allocations` | `{ allocations: Allocation[] }` |
| `POST` | `/api/allocations` | Body: `{ patientId, bedId, confirmedBy, notes?, recommendationScore? }` → `201 { allocation: Allocation }` or `409 { error, code: "bed_unavailable" }` |
| `GET` | `/api/snapshot` | `{ departments, beds, patients, activity }` in one workspace-scoped response |
| `GET` | `/api/health` | Unauthenticated health check: `{ ok, supabaseReachable, allowDemoFallback, code? }` |
| `POST` | `/api/demo/reset` | Resets only the caller's own Supabase demo workspace |

## Plugging In a Real Hospital Feed

### 1. REST / EHR Backend
Update `src/app/api/*` route handlers (or point `liveProvider` directly to your backend base URL) to query your database or hospital capacity service, mapping records into `Bed`, `Patient`, `Alert`, `ActivityEvent`, and `Allocation`.

### 2. HL7 FHIR / ADT Feeds
Map inbound ADT events (`ADT^A01` admit, `ADT^A02` transfer, `ADT^A03` discharge) or FHIR `Location` / `Encounter` / `Task` resources in a server-side adapter before returning data from `/api/beds` and `/api/patients`:
- Strip direct identifiers (names, MRNs, DOBs) and map to pseudonymous IDs (`Patient.id`).
- Translate FHIR `Location.operationalStatus` into `BedStatus` (`available`, `occupied`, `cleaning`, `reserved`, `out_of_service`).
- Translate isolation precautions into `IsolationType` (`none`, `contact`, `droplet`, `airborne`).

### 3. Real-Time Updates (WebSockets / SSE)
`liveProvider.subscribe(listener)` currently polls every 30 seconds. Replace it with an `EventSource` (`/api/events` SSE stream) or WebSocket client that invokes `listener()` whenever bed status or queue changes arrive.
