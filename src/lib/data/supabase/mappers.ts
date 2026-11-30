import { z } from "zod";
import type {
  ActivityEvent,
  Allocation,
  Bed,
  Department,
  Patient,
} from "@/types";
import {
  BedUnavailableError,
  PatientNotPendingError,
  RepositoryUnavailableError,
} from "../repository";

const CareRequirementSchema = z.enum([
  "monitor",
  "oxygen",
  "ventilator",
  "negative_pressure",
  "bariatric",
]);

const IsolationTypeSchema = z.enum(["none", "contact", "droplet", "airborne"]);

export const DepartmentRowSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  floor: z.number().int(),
  wing: z.string(),
});

export const BedRowSchema = z.object({
  id: z.string(),
  code: z.string(),
  department_id: z.string(),
  department_name: z.string(),
  room: z.string(),
  status: z.enum([
    "available",
    "occupied",
    "cleaning",
    "reserved",
    "out_of_service",
  ]),
  features: z.array(CareRequirementSchema),
  supports_isolation: z.array(IsolationTypeSchema),
  assigned_patient_id: z.string().nullable().optional(),
  updated_at: z.string(),
});

export const PatientRowSchema = z.object({
  id: z.string(),
  age_group: z.string(),
  priority: z.enum(["P1", "P2", "P3", "P4"]),
  preferred_department_id: z.string(),
  isolation: IsolationTypeSchema,
  required_care: z.array(CareRequirementSchema),
  status: z.enum(["pending", "admitted", "discharged"]),
  assigned_bed_id: z.string().nullable().optional(),
  waiting_since: z.string(),
  clinical_summary: z.string(),
});

export const AllocationRowSchema = z.object({
  id: z.string(),
  patient_id: z.string(),
  bed_id: z.string(),
  department_id: z.string(),
  confirmed_by: z.string(),
  confirmed_at: z.string(),
  notes: z.string().nullable().optional(),
  recommendation_score: z.number().int().nullable().optional(),
});

export const ActivityEventRowSchema = z.object({
  id: z.string(),
  type: z.enum([
    "allocation_confirmed",
    "bed_released",
    "cleaning_completed",
    "cleaning_started",
    "patient_queued",
    "alert_triggered",
  ]),
  summary: z.string(),
  actor: z.string(),
  timestamp: z.string(),
  patient_id: z.string().nullable().optional(),
  bed_id: z.string().nullable().optional(),
  department_id: z.string().nullable().optional(),
});

export function mapDepartmentRow(raw: unknown): Department {
  const row = DepartmentRowSchema.parse(raw);
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    floor: row.floor,
    wing: row.wing,
  };
}

export function mapBedRow(raw: unknown): Bed {
  const row = BedRowSchema.parse(raw);
  return {
    id: row.id,
    code: row.code,
    departmentId: row.department_id,
    departmentName: row.department_name,
    room: row.room,
    status: row.status,
    features: row.features,
    supportsIsolation: row.supports_isolation,
    ...(row.assigned_patient_id
      ? { assignedPatientId: row.assigned_patient_id }
      : {}),
    updatedAt: row.updated_at,
  };
}

export function mapPatientRow(raw: unknown): Patient {
  const row = PatientRowSchema.parse(raw);
  return {
    id: row.id,
    ageGroup: row.age_group,
    priority: row.priority,
    preferredDepartmentId: row.preferred_department_id,
    isolation: row.isolation,
    requiredCare: row.required_care,
    status: row.status,
    ...(row.assigned_bed_id ? { assignedBedId: row.assigned_bed_id } : {}),
    waitingSince: row.waiting_since,
    clinicalSummary: row.clinical_summary,
  };
}

export function mapAllocationRow(raw: unknown): Allocation {
  const row = AllocationRowSchema.parse(raw);
  return {
    id: row.id,
    patientId: row.patient_id,
    bedId: row.bed_id,
    departmentId: row.department_id,
    confirmedBy: row.confirmed_by,
    confirmedAt: row.confirmed_at,
    ...(row.notes ? { notes: row.notes } : {}),
    ...(typeof row.recommendation_score === "number"
      ? { recommendationScore: row.recommendation_score }
      : {}),
  };
}

export function mapActivityEventRow(raw: unknown): ActivityEvent {
  const row = ActivityEventRowSchema.parse(raw);
  return {
    id: row.id,
    type: row.type,
    summary: row.summary,
    actor: row.actor,
    timestamp: row.timestamp,
    ...(row.patient_id ? { patientId: row.patient_id } : {}),
    ...(row.bed_id ? { bedId: row.bed_id } : {}),
    ...(row.department_id ? { departmentId: row.department_id } : {}),
  };
}

export interface RpcErrorLike {
  message?: string;
  details?: string;
  code?: string;
}

/**
 * Translate Postgres / Supabase RPC errors into typed domain errors.
 */
export function mapRpcError(error: RpcErrorLike): Error {
  const msg = error.message ?? "";
  const detail = error.details ?? "";
  const combined = `${msg} ${detail}`.toLowerCase();

  if (
    combined.includes("bed_unavailable") ||
    combined.includes("idx_allocations_active_bed")
  ) {
    return new BedUnavailableError(
      detail || "Bed is not available for assignment.",
    );
  }

  if (
    combined.includes("patient_not_pending") ||
    combined.includes("idx_allocations_active_patient")
  ) {
    return new PatientNotPendingError(
      detail || "Patient is not pending placement.",
    );
  }

  if (
    combined.includes("fetch failed") ||
    combined.includes("econnrefused") ||
    combined.includes("enotfound") ||
    combined.includes("network")
  ) {
    return new RepositoryUnavailableError(
      "supabase_unreachable",
      "Supabase database is currently unreachable.",
    );
  }

  return new Error(msg || "Database operation failed.");
}
