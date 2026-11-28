import { createDemoDataset, type DemoDataset } from "@/data/demo";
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

const STORAGE_KEY = "bedwise.demo.state.v1";

interface DemoStoreState extends DemoDataset {
  allocations: Allocation[];
}

let memoryState: DemoStoreState | null = null;
const listeners = new Set<() => void>();

function createInitialState(): DemoStoreState {
  return {
    ...createDemoDataset(),
    allocations: [],
  };
}

function readState(): DemoStoreState {
  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoStoreState;
        memoryState = parsed;
        return parsed;
      }
    } catch {
      // Ignore storage errors and fall back to memoryState
    }
  }

  if (!memoryState) {
    memoryState = createInitialState();
    writeState(memoryState);
  }
  return memoryState;
}

function writeState(next: DemoStoreState): void {
  memoryState = next;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota/private-mode errors
    }
  }
}

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Demo DataProvider backed by a client store persisted to sessionStorage.
 * Keeps demo state consistent across navigations on serverless deployments.
 */
export const demoProvider: DataProvider = {
  async getBeds(): Promise<Bed[]> {
    return [...readState().beds];
  },

  async getPatients(): Promise<Patient[]> {
    return [...readState().patients];
  },

  async getAlerts(): Promise<Alert[]> {
    return [...readState().alerts];
  },

  async getActivity(): Promise<ActivityEvent[]> {
    return [...readState().activity];
  },

  async allocate(input: AllocateInput): Promise<Allocation> {
    const state = readState();
    const bedIndex = state.beds.findIndex((b) => b.id === input.bedId);
    const patientIndex = state.patients.findIndex(
      (p) => p.id === input.patientId,
    );

    if (bedIndex === -1) {
      throw new Error(`Bed ${input.bedId} not found.`);
    }
    if (patientIndex === -1) {
      throw new Error(`Patient ${input.patientId} not found.`);
    }

    const bed = state.beds[bedIndex];
    if (bed.status !== "available" && bed.status !== "reserved") {
      throw new Error(`Bed ${bed.code} is not available for assignment.`);
    }

    const now = new Date().toISOString();
    const allocation: Allocation = {
      id: `alloc-${Date.now()}`,
      patientId: input.patientId,
      bedId: input.bedId,
      departmentId: bed.departmentId,
      confirmedBy: input.confirmedBy,
      confirmedAt: now,
      notes: input.notes,
      recommendationScore: input.recommendationScore,
    };

    const nextBeds = [...state.beds];
    nextBeds[bedIndex] = {
      ...bed,
      status: "occupied",
      assignedPatientId: input.patientId,
      updatedAt: now,
    };

    const nextPatients = [...state.patients];
    nextPatients[patientIndex] = {
      ...nextPatients[patientIndex],
      status: "admitted",
      assignedBedId: bed.id,
    };

    const nextEvent: ActivityEvent = {
      id: `act-${Date.now()}`,
      type: "allocation_confirmed",
      summary: `${input.patientId} confirmed into ${bed.code}.`,
      actor: input.confirmedBy,
      timestamp: now,
      patientId: input.patientId,
      bedId: bed.id,
      departmentId: bed.departmentId,
    };

    writeState({
      ...state,
      beds: nextBeds,
      patients: nextPatients,
      allocations: [allocation, ...state.allocations],
      activity: [nextEvent, ...state.activity].slice(0, 30),
    });
    notify();

    return allocation;
  },

  async release(input: ReleaseInput): Promise<void> {
    const state = readState();
    const bedIndex = state.beds.findIndex((b) => b.id === input.bedId);
    if (bedIndex === -1) {
      throw new Error(`Bed ${input.bedId} not found.`);
    }

    const bed = state.beds[bedIndex];
    const now = new Date().toISOString();
    const nextStatus = input.nextStatus ?? "cleaning";

    const nextBeds = [...state.beds];
    nextBeds[bedIndex] = {
      ...bed,
      status: nextStatus,
      assignedPatientId: undefined,
      updatedAt: now,
    };

    const nextPatients = state.patients.map((patient) =>
      patient.id === bed.assignedPatientId
        ? { ...patient, status: "discharged" as const, assignedBedId: undefined }
        : patient,
    );

    const nextEvent: ActivityEvent = {
      id: `act-${Date.now()}`,
      type: "bed_released",
      summary: `Bed ${bed.code} released (${nextStatus}).`,
      actor: input.actor ?? "Ward Nurse",
      timestamp: now,
      patientId: bed.assignedPatientId,
      bedId: bed.id,
      departmentId: bed.departmentId,
    };

    writeState({
      ...state,
      beds: nextBeds,
      patients: nextPatients,
      activity: [nextEvent, ...state.activity].slice(0, 30),
    });
    notify();
  },

  async addPatient(input: CreatePatientInput): Promise<Patient> {
    const state = readState();
    const normalizedId = input.id.trim().toUpperCase();
    if (state.patients.some((p) => p.id.toUpperCase() === normalizedId)) {
      throw new Error(`Patient ${normalizedId} already exists in the queue.`);
    }

    const now = new Date().toISOString();
    const patient: Patient = {
      id: normalizedId,
      ageGroup: input.ageGroup,
      priority: input.priority,
      preferredDepartmentId: input.preferredDepartmentId,
      isolation: input.isolation,
      requiredCare: input.requiredCare,
      status: "pending",
      waitingSince: now,
      clinicalSummary: input.clinicalSummary.trim(),
    };

    const nextEvent: ActivityEvent = {
      id: `act-${Date.now()}`,
      type: "patient_queued",
      summary: `${patient.id} added to ${patient.preferredDepartmentId.toUpperCase()} queue (${patient.priority}).`,
      actor: "Intake Desk",
      timestamp: now,
      patientId: patient.id,
      departmentId: patient.preferredDepartmentId,
    };

    writeState({
      ...state,
      patients: [patient, ...state.patients],
      activity: [nextEvent, ...state.activity].slice(0, 30),
    });
    notify();

    return patient;
  },

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  resetDemo(): void {
    const fresh = createInitialState();
    writeState(fresh);
    notify();
  },
};

/**
 * Optional demo ticker step: transitions one non-airborne cleaning bed to available
 * and logs a housekeeping completion event without altering airborne edge cases.
 */
export function simulateDemoTick(): void {
  const state = readState();
  const cleaningBedIndex = state.beds.findIndex(
    (b) =>
      b.status === "cleaning" && !b.supportsIsolation.includes("airborne"),
  );
  if (cleaningBedIndex === -1) return;

  const bed = state.beds[cleaningBedIndex];
  const now = new Date().toISOString();
  const nextBeds = [...state.beds];
  nextBeds[cleaningBedIndex] = {
    ...bed,
    status: "available",
    updatedAt: now,
  };

  const nextEvent: ActivityEvent = {
    id: `act-${Date.now()}`,
    type: "cleaning_completed",
    summary: `Bed ${bed.code} marked available after housekeeping.`,
    actor: "Environmental Services",
    timestamp: now,
    bedId: bed.id,
    departmentId: bed.departmentId,
  };

  writeState({
    ...state,
    beds: nextBeds,
    activity: [nextEvent, ...state.activity].slice(0, 30),
  });
  notify();
}
