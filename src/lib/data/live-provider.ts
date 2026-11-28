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
import type { DataProvider } from "./provider";

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw new Error(`Request to ${url} failed with status ${response.status}.`);
  }

  return (await response.json()) as T;
}

/**
 * Live DataProvider calling `/api/*` endpoints.
 * Replace or extend these calls when connecting a real hospital ADT/FHIR backend.
 */
export const liveProvider: DataProvider = {
  async getBeds(): Promise<Bed[]> {
    const res = await fetchJson<{ beds: Bed[] }>("/api/beds");
    return res.beds;
  },

  async getPatients(): Promise<Patient[]> {
    const res = await fetchJson<{ patients: Patient[] }>("/api/patients");
    return res.patients;
  },

  async getAlerts(): Promise<Alert[]> {
    const res = await fetchJson<{ alerts: Alert[] }>("/api/alerts");
    return res.alerts;
  },

  async getActivity(): Promise<ActivityEvent[]> {
    const res = await fetchJson<{ activity: ActivityEvent[] }>("/api/activity");
    return res.activity;
  },

  async allocate(input: AllocateInput): Promise<Allocation> {
    const res = await fetchJson<{ allocation: Allocation }>("/api/allocations", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return res.allocation;
  },

  async release(input: ReleaseInput): Promise<void> {
    await fetchJson<{ ok: boolean }>("/api/beds", {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },

  async addPatient(input: CreatePatientInput): Promise<Patient> {
    const res = await fetchJson<{ patient: Patient }>("/api/patients", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return res.patient;
  },

  subscribe(listener: () => void): () => void {
    // Poll every 30s by default; swap for EventSource (SSE) or WebSocket in production.
    const id = setInterval(listener, 30_000);
    return () => clearInterval(id);
  },
};
