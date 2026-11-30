import type {
  ActivityEvent,
  Alert,
  AllocateInput,
  Allocation,
  Bed,
  CreatePatientInput,
  Patient,
  ReleaseInput,
} from "@/types";
import { demoProvider } from "./demo-provider";
import {
  evaluateLiveFallback,
  LiveBedUnavailableError,
  type HealthCheckPayload,
} from "./fallback-policy";
import { getDataSourceMode, type DataProvider } from "./provider";

const POLL_INTERVAL_MS = 10_000;
const FALLBACK_STORAGE_KEY = "bedwise.live.fallback.v1";

interface SnapshotPayload {
  beds: Bed[];
  patients: Patient[];
  activity: ActivityEvent[];
}

let fallbackActive = false;
let healthChecked = false;
let healthCheckPromise: Promise<boolean> | null = null;
let cachedSnapshot: SnapshotPayload | null = null;

const liveListeners = new Set<() => void>();
const modeListeners = new Set<() => void>();

function notifyLiveListeners(): void {
  for (const listener of liveListeners) {
    listener();
  }
}

function notifyModeListeners(): void {
  for (const listener of modeListeners) {
    listener();
  }
}

function activateFallback(): void {
  if (fallbackActive) return;
  fallbackActive = true;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(FALLBACK_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  }
  notifyModeListeners();
}

export function isLiveDemoFallbackActive(): boolean {
  if (fallbackActive) return true;
  if (typeof window !== "undefined") {
    try {
      if (window.sessionStorage.getItem(FALLBACK_STORAGE_KEY) === "1") {
        fallbackActive = true;
        return true;
      }
    } catch {
      // Ignore storage errors
    }
  }
  return false;
}

export function subscribeDataSourceChange(listener: () => void): () => void {
  modeListeners.add(listener);
  return () => {
    modeListeners.delete(listener);
  };
}

export function getActiveDataSourceLabel(): "Browser demo" | "Supabase demo copy" {
  if (getDataSourceMode() === "demo" || isLiveDemoFallbackActive()) {
    return "Browser demo";
  }
  return "Supabase demo copy";
}

async function ensureLiveHealthy(): Promise<boolean> {
  if (isLiveDemoFallbackActive()) return false;
  if (healthChecked) return true;
  if (healthCheckPromise) return healthCheckPromise;

  healthCheckPromise = (async () => {
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const payload = (await res.json().catch(() => null)) as HealthCheckPayload | null;
      const decision = evaluateLiveFallback(payload, false);
      if (decision.useDemoFallback) {
        activateFallback();
        return false;
      }
      if (!res.ok) {
        throw new Error(
          payload?.code === "supabase_not_configured"
            ? "Live database is not configured and demo fallback is disabled."
            : "Live database is unreachable.",
        );
      }
      healthChecked = true;
      return true;
    } catch (err) {
      if (err instanceof Error && err.message.includes("disabled")) {
        throw err;
      }
      const decision = evaluateLiveFallback(null, true);
      if (decision.useDemoFallback) {
        activateFallback();
        return false;
      }
      throw err;
    } finally {
      healthCheckPromise = null;
    }
  })();

  return healthCheckPromise;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const errBody = (await response.json().catch(() => null)) as {
      error?: string;
      code?: string;
    } | null;

    if (response.status === 409 && errBody?.code === "bed_unavailable") {
      throw new LiveBedUnavailableError(
        errBody.error ?? "Bed is not available for assignment.",
      );
    }

    throw new Error(
      errBody?.error ??
        `Request to ${url} failed with status ${response.status}.`,
    );
  }

  return (await response.json()) as T;
}

async function refreshSnapshot(): Promise<SnapshotPayload> {
  const snap = await fetchJson<SnapshotPayload>("/api/snapshot");
  cachedSnapshot = snap;
  return snap;
}

/**
 * Live DataProvider calling `/api/*` endpoints backed by Supabase workspaces,
 * with explicit session fallback to `demoProvider` if `/api/health` fails.
 */
export const liveProvider: DataProvider = {
  async getBeds(): Promise<Bed[]> {
    const ok = await ensureLiveHealthy();
    if (!ok) return demoProvider.getBeds();

    if (cachedSnapshot) return cachedSnapshot.beds;
    const res = await fetchJson<{ beds: Bed[] }>("/api/beds");
    return res.beds;
  },

  async getPatients(): Promise<Patient[]> {
    const ok = await ensureLiveHealthy();
    if (!ok) return demoProvider.getPatients();

    if (cachedSnapshot) return cachedSnapshot.patients;
    const res = await fetchJson<{ patients: Patient[] }>("/api/patients");
    return res.patients;
  },

  async getAlerts(): Promise<Alert[]> {
    const ok = await ensureLiveHealthy();
    if (!ok) return demoProvider.getAlerts();

    const res = await fetchJson<{ alerts: Alert[] }>("/api/alerts");
    return res.alerts;
  },

  async getActivity(): Promise<ActivityEvent[]> {
    const ok = await ensureLiveHealthy();
    if (!ok) return demoProvider.getActivity();

    if (cachedSnapshot) return cachedSnapshot.activity;
    const res = await fetchJson<{ activity: ActivityEvent[] }>("/api/activity");
    return res.activity;
  },

  async allocate(input: AllocateInput): Promise<Allocation> {
    const ok = await ensureLiveHealthy();
    if (!ok) return demoProvider.allocate(input);

    const res = await fetchJson<{ allocation: Allocation }>("/api/allocations", {
      method: "POST",
      body: JSON.stringify(input),
    });
    cachedSnapshot = null;
    notifyLiveListeners();
    return res.allocation;
  },

  async release(input: ReleaseInput): Promise<void> {
    const ok = await ensureLiveHealthy();
    if (!ok) return demoProvider.release(input);

    await fetchJson<{ ok: boolean }>("/api/beds", {
      method: "PATCH",
      body: JSON.stringify(input),
    });
    cachedSnapshot = null;
    notifyLiveListeners();
  },

  async addPatient(input: CreatePatientInput): Promise<Patient> {
    const ok = await ensureLiveHealthy();
    if (!ok) return demoProvider.addPatient(input);

    const res = await fetchJson<{ patient: Patient }>("/api/patients", {
      method: "POST",
      body: JSON.stringify(input),
    });
    cachedSnapshot = null;
    notifyLiveListeners();
    return res.patient;
  },

  subscribe(listener: () => void): () => void {
    liveListeners.add(listener);
    const demoUnsub = demoProvider.subscribe(listener);

    let timer: ReturnType<typeof setInterval> | null = null;

    const pollIfVisible = () => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState !== "visible"
      ) {
        return;
      }
      if (isLiveDemoFallbackActive()) return;
      void refreshSnapshot()
        .then(() => {
          notifyLiveListeners();
        })
        .catch(() => {
          // Keep polling; explicit errors surface on direct queries/mutations
        });
    };

    const startTimer = () => {
      if (timer !== null) return;
      timer = setInterval(pollIfVisible, POLL_INTERVAL_MS);
    };

    const stopTimer = () => {
      if (timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        startTimer();
        pollIfVisible();
      } else {
        stopTimer();
      }
    };

    if (typeof document !== "undefined") {
      if (document.visibilityState === "visible") {
        startTimer();
      }
      document.addEventListener("visibilitychange", handleVisibility);
    }

    return () => {
      liveListeners.delete(listener);
      demoUnsub();
      stopTimer();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibility);
      }
    };
  },

  async resetDemo(): Promise<void> {
    if (isLiveDemoFallbackActive()) {
      demoProvider.resetDemo?.();
      return;
    }
    await fetchJson<{ ok: boolean }>("/api/demo/reset", {
      method: "POST",
    });
    cachedSnapshot = null;
    notifyLiveListeners();
  },
};
