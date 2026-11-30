import type {
  ActivityEvent,
  AllocateInput,
  Allocation,
  Bed,
  CreatePatientInput,
  Department,
  Patient,
  ReleaseInput,
} from "@/types";

export type RepositoryErrorCode =
  | "bed_unavailable"
  | "patient_not_pending"
  | "patient_exists"
  | "workspace_not_found"
  | "supabase_not_configured"
  | "supabase_unreachable";

export class BedUnavailableError extends Error {
  readonly code = "bed_unavailable" as const;

  constructor(message = "Bed is not available for assignment.") {
    super(message);
    this.name = "BedUnavailableError";
  }
}

export class PatientNotPendingError extends Error {
  readonly code = "patient_not_pending" as const;

  constructor(message = "Patient is not pending placement.") {
    super(message);
    this.name = "PatientNotPendingError";
  }
}

export class PatientExistsError extends Error {
  readonly code = "patient_exists" as const;

  constructor(message = "Patient already exists in the queue.") {
    super(message);
    this.name = "PatientExistsError";
  }
}

export class RepositoryUnavailableError extends Error {
  readonly code: "supabase_not_configured" | "supabase_unreachable";

  constructor(
    code: "supabase_not_configured" | "supabase_unreachable",
    message: string,
  ) {
    super(message);
    this.name = "RepositoryUnavailableError";
    this.code = code;
  }
}

export interface WorkspaceSnapshot {
  departments: Department[];
  beds: Bed[];
  patients: Patient[];
  activity: ActivityEvent[];
}

export interface EnsureWorkspaceResult {
  workspaceId: string;
  created: boolean;
}

/**
 * Server-side data repository interface for workspace-scoped bed allocation.
 */
export interface BedWiseRepository {
  ensureWorkspace(workspaceId?: string): Promise<EnsureWorkspaceResult>;
  resetWorkspace(workspaceId: string): Promise<void>;
  getDepartments(workspaceId: string): Promise<Department[]>;
  getBeds(workspaceId: string): Promise<Bed[]>;
  getPatients(workspaceId: string): Promise<Patient[]>;
  getActivity(workspaceId: string): Promise<ActivityEvent[]>;
  getAllocations(workspaceId: string): Promise<Allocation[]>;
  getSnapshot(workspaceId: string): Promise<WorkspaceSnapshot>;
  allocate(workspaceId: string, input: AllocateInput): Promise<Allocation>;
  release(workspaceId: string, input: ReleaseInput): Promise<void>;
  addPatient(workspaceId: string, input: CreatePatientInput): Promise<Patient>;
  checkHealth(): Promise<{ ok: boolean; code?: "supabase_not_configured" | "supabase_unreachable" }>;
}
