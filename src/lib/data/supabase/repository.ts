import "server-only";

import { evaluateHardConstraints } from "@/lib/allocation";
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
import {
  BedUnavailableError,
  PatientExistsError,
  RepositoryUnavailableError,
  type BedWiseRepository,
  type EnsureWorkspaceResult,
  type WorkspaceSnapshot,
} from "../repository";
import { getSupabaseAdminClient } from "./client";
import {
  mapActivityEventRow,
  mapAllocationRow,
  mapBedRow,
  mapDepartmentRow,
  mapPatientRow,
  mapRpcError,
} from "./mappers";

export const supabaseRepository: BedWiseRepository = {
  async ensureWorkspace(workspaceId?: string): Promise<EnsureWorkspaceResult> {
    const supabase = getSupabaseAdminClient();

    if (workspaceId && workspaceId !== "template") {
      const { data, error } = await supabase
        .from("workspaces")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("id", workspaceId)
        .eq("kind", "demo")
        .select("id")
        .maybeSingle();

      if (error) throw mapRpcError(error);
      if (data?.id) {
        return { workspaceId: String(data.id), created: false };
      }
    }

    const { data: createdId, error: rpcErr } =
      await supabase.rpc("create_workspace");
    if (rpcErr || typeof createdId !== "string") {
      throw rpcErr
        ? mapRpcError(rpcErr)
        : new RepositoryUnavailableError(
            "supabase_unreachable",
            "Could not initialize demo workspace.",
          );
    }

    return { workspaceId: createdId, created: true };
  },

  async resetWorkspace(workspaceId: string): Promise<void> {
    const supabase = getSupabaseAdminClient();
    const { error } = await supabase.rpc("reset_workspace", {
      p_workspace_id: workspaceId,
    });
    if (error) throw mapRpcError(error);
  },

  async getDepartments(workspaceId: string): Promise<Department[]> {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("departments")
      .select("id, code, name, floor, wing")
      .eq("workspace_id", workspaceId)
      .order("id");
    if (error) throw mapRpcError(error);
    return (data ?? []).map(mapDepartmentRow);
  },

  async getBeds(workspaceId: string): Promise<Bed[]> {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("beds")
      .select(
        "id, code, department_id, department_name, room, status, features, supports_isolation, assigned_patient_id, updated_at",
      )
      .eq("workspace_id", workspaceId)
      .order("id");
    if (error) throw mapRpcError(error);
    return (data ?? []).map(mapBedRow);
  },

  async getPatients(workspaceId: string): Promise<Patient[]> {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("patients")
      .select(
        "id, age_group, priority, preferred_department_id, isolation, required_care, status, assigned_bed_id, waiting_since, clinical_summary",
      )
      .eq("workspace_id", workspaceId)
      .order("waiting_since", { ascending: true });
    if (error) throw mapRpcError(error);
    return (data ?? []).map(mapPatientRow);
  },

  async getActivity(workspaceId: string): Promise<ActivityEvent[]> {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("activity_events")
      .select(
        "id, type, summary, actor, timestamp, patient_id, bed_id, department_id",
      )
      .eq("workspace_id", workspaceId)
      .order("timestamp", { ascending: false })
      .limit(30);
    if (error) throw mapRpcError(error);
    return (data ?? []).map(mapActivityEventRow);
  },

  async getAllocations(workspaceId: string): Promise<Allocation[]> {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("allocations")
      .select(
        "id, patient_id, bed_id, department_id, confirmed_by, confirmed_at, notes, recommendation_score",
      )
      .eq("workspace_id", workspaceId)
      .is("released_at", null)
      .order("confirmed_at", { ascending: false });
    if (error) throw mapRpcError(error);
    return (data ?? []).map(mapAllocationRow);
  },

  async getSnapshot(workspaceId: string): Promise<WorkspaceSnapshot> {
    const [departments, beds, patients, activity] = await Promise.all([
      this.getDepartments(workspaceId),
      this.getBeds(workspaceId),
      this.getPatients(workspaceId),
      this.getActivity(workspaceId),
    ]);
    return { departments, beds, patients, activity };
  },

  async allocate(
    workspaceId: string,
    input: AllocateInput,
  ): Promise<Allocation> {
    const supabase = getSupabaseAdminClient();

    // Re-run hard constraints server-side before invoking the atomic RPC
    const [bedRes, patRes] = await Promise.all([
      supabase
        .from("beds")
        .select(
          "id, code, department_id, department_name, room, status, features, supports_isolation, assigned_patient_id, updated_at",
        )
        .eq("workspace_id", workspaceId)
        .eq("id", input.bedId)
        .maybeSingle(),
      supabase
        .from("patients")
        .select(
          "id, age_group, priority, preferred_department_id, isolation, required_care, status, assigned_bed_id, waiting_since, clinical_summary",
        )
        .eq("workspace_id", workspaceId)
        .eq("id", input.patientId)
        .maybeSingle(),
    ]);

    if (bedRes.error) throw mapRpcError(bedRes.error);
    if (patRes.error) throw mapRpcError(patRes.error);
    if (!bedRes.data) {
      throw new BedUnavailableError(`Bed ${input.bedId} not found.`);
    }
    if (!patRes.data) {
      throw new BedUnavailableError(`Patient ${input.patientId} not found.`);
    }

    const bed = mapBedRow(bedRes.data);
    const patient = mapPatientRow(patRes.data);
    const check = evaluateHardConstraints(patient, bed);
    if (!check.passed) {
      throw new BedUnavailableError(
        check.reasons[0] ?? `Bed ${bed.code} is not available for assignment.`,
      );
    }

    const { data, error } = await supabase.rpc("allocate_bed", {
      p_workspace_id: workspaceId,
      p_patient_id: input.patientId,
      p_bed_id: input.bedId,
      p_confirmed_by: input.confirmedBy,
      p_notes: input.notes ?? null,
      p_recommendation_score: input.recommendationScore ?? null,
    });

    if (error) throw mapRpcError(error);
    return mapAllocationRow(data);
  },

  async release(workspaceId: string, input: ReleaseInput): Promise<void> {
    const supabase = getSupabaseAdminClient();
    const { error } = await supabase.rpc("release_bed", {
      p_workspace_id: workspaceId,
      p_bed_id: input.bedId,
      p_next_status: input.nextStatus ?? "cleaning",
      p_actor: input.actor ?? "Ward Nurse",
    });
    if (error) throw mapRpcError(error);
  },

  async addPatient(
    workspaceId: string,
    input: CreatePatientInput,
  ): Promise<Patient> {
    const supabase = getSupabaseAdminClient();
    const normalizedId = input.id.trim().toUpperCase();

    const { data: existing, error: dupErr } = await supabase
      .from("patients")
      .select("id")
      .eq("workspace_id", workspaceId)
      .ilike("id", normalizedId)
      .maybeSingle();

    if (dupErr) throw mapRpcError(dupErr);
    if (existing) {
      throw new PatientExistsError(
        `Patient ${normalizedId} already exists in the queue.`,
      );
    }

    const now = new Date().toISOString();
    const { data: inserted, error: insertErr } = await supabase
      .from("patients")
      .insert({
        workspace_id: workspaceId,
        id: normalizedId,
        age_group: input.ageGroup,
        priority: input.priority,
        preferred_department_id: input.preferredDepartmentId,
        isolation: input.isolation,
        required_care: input.requiredCare,
        status: "pending",
        waiting_since: now,
        clinical_summary: input.clinicalSummary.trim(),
      })
      .select(
        "id, age_group, priority, preferred_department_id, isolation, required_care, status, assigned_bed_id, waiting_since, clinical_summary",
      )
      .single();

    if (insertErr) throw mapRpcError(insertErr);

    const { error: actErr } = await supabase.from("activity_events").insert({
      workspace_id: workspaceId,
      id: `act-${Date.now()}`,
      type: "patient_queued",
      summary: `${normalizedId} added to ${input.preferredDepartmentId.toUpperCase()} queue (${input.priority}).`,
      actor: "Intake Desk",
      timestamp: now,
      patient_id: normalizedId,
      department_id: input.preferredDepartmentId,
    });
    if (actErr) throw mapRpcError(actErr);

    return mapPatientRow(inserted);
  },

  async checkHealth(): Promise<{
    ok: boolean;
    code?: "supabase_not_configured" | "supabase_unreachable";
  }> {
    try {
      const supabase = getSupabaseAdminClient();
      const { error } = await supabase
        .from("workspaces")
        .select("id")
        .limit(1);
      if (error) {
        return { ok: false, code: "supabase_unreachable" };
      }
      return { ok: true };
    } catch (err) {
      if (err instanceof RepositoryUnavailableError) {
        return { ok: false, code: err.code };
      }
      return { ok: false, code: "supabase_unreachable" };
    }
  },
};
