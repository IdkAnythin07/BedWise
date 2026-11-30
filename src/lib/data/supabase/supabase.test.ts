import { describe, expect, it } from "vitest";
import { evaluateLiveFallback } from "../fallback-policy";
import {
  BedUnavailableError,
  PatientNotPendingError,
  RepositoryUnavailableError,
} from "../repository";
import { resolveWorkspaceForSession } from "../workspace-resolver";
import {
  mapActivityEventRow,
  mapAllocationRow,
  mapBedRow,
  mapDepartmentRow,
  mapPatientRow,
  mapRpcError,
} from "./mappers";

describe("Supabase row mappers, RPC errors, workspace resolution & fallback", () => {
  it("maps snake_case Supabase rows into camelCase domain types", () => {
    expect(
      mapDepartmentRow({
        id: "icu",
        code: "ICU",
        name: "Intensive Care Unit",
        floor: 3,
        wing: "A",
      }),
    ).toEqual({
      id: "icu",
      code: "ICU",
      name: "Intensive Care Unit",
      floor: 3,
      wing: "A",
    });

    const bed = mapBedRow({
      id: "bed-icu-301",
      code: "ICU-301",
      department_id: "icu",
      department_name: "Intensive Care Unit",
      room: "3A-01",
      status: "available",
      features: ["monitor", "oxygen"],
      supports_isolation: ["none", "contact"],
      assigned_patient_id: null,
      updated_at: "2026-11-30T10:00:00.000Z",
    });
    expect(bed.departmentId).toBe("icu");
    expect(bed.supportsIsolation).toEqual(["none", "contact"]);
    expect("assignedPatientId" in bed).toBe(false);

    const patient = mapPatientRow({
      id: "DP-1001",
      age_group: "60–69",
      priority: "P1",
      preferred_department_id: "icu",
      isolation: "airborne",
      required_care: ["monitor", "ventilator"],
      status: "pending",
      assigned_bed_id: null,
      waiting_since: "2026-11-30T09:00:00.000Z",
      clinical_summary: "Acute respiratory distress.",
    });
    expect(patient.preferredDepartmentId).toBe("icu");
    expect(patient.requiredCare).toEqual(["monitor", "ventilator"]);

    const allocation = mapAllocationRow({
      id: "alloc-1",
      patient_id: "DP-1001",
      bed_id: "bed-icu-301",
      department_id: "icu",
      confirmed_by: "Charge Nurse",
      confirmed_at: "2026-11-30T10:05:00.000Z",
      notes: "Verified",
      recommendation_score: 92,
    });
    expect(allocation.bedId).toBe("bed-icu-301");
    expect(allocation.recommendationScore).toBe(92);

    const event = mapActivityEventRow({
      id: "act-1",
      type: "allocation_confirmed",
      summary: "DP-1001 confirmed into ICU-301.",
      actor: "Charge Nurse",
      timestamp: "2026-11-30T10:05:00.000Z",
      patient_id: "DP-1001",
      bed_id: "bed-icu-301",
      department_id: "icu",
    });
    expect(event.patientId).toBe("DP-1001");
  });

  it("rejects invalid domain enum values in row mappers", () => {
    expect(() =>
      mapBedRow({
        id: "bed-1",
        code: "ICU-1",
        department_id: "icu",
        department_name: "ICU",
        room: "1",
        status: "invalid_status",
        features: [],
        supports_isolation: [],
        updated_at: "2026-11-30T10:00:00.000Z",
      }),
    ).toThrow();
  });

  it("maps RPC and network errors to typed repository errors", () => {
    expect(mapRpcError({ message: "bed_unavailable" })).toBeInstanceOf(
      BedUnavailableError,
    );
    expect(
      mapRpcError({ message: "duplicate key idx_allocations_active_bed" }),
    ).toBeInstanceOf(BedUnavailableError);
    expect(mapRpcError({ message: "patient_not_pending" })).toBeInstanceOf(
      PatientNotPendingError,
    );
    expect(mapRpcError({ message: "fetch failed" })).toBeInstanceOf(
      RepositoryUnavailableError,
    );
  });

  it("resolves workspace sessions and marks cookie reissue only when needed", async () => {
    const unauth = await resolveWorkspaceForSession(null, async () => ({
      workspaceId: "ws-1",
      created: true,
    }));
    expect(unauth).toEqual({ ok: false, status: 401, error: "Unauthorized." });

    const created = await resolveWorkspaceForSession(
      { email: "nurse@bedwise.demo", role: "Charge Nurse", exp: 9999999999 },
      async () => ({ workspaceId: "ws-new", created: true }),
    );
    expect(created).toMatchObject({
      ok: true,
      workspaceId: "ws-new",
      reissued: true,
    });

    const reused = await resolveWorkspaceForSession(
      {
        email: "nurse@bedwise.demo",
        role: "Charge Nurse",
        exp: 9999999999,
        workspaceId: "ws-existing",
      },
      async () => ({ workspaceId: "ws-existing", created: false }),
    );
    expect(reused).toMatchObject({
      ok: true,
      workspaceId: "ws-existing",
      reissued: false,
    });

    const unavailable = await resolveWorkspaceForSession(
      { email: "nurse@bedwise.demo", role: "Charge Nurse", exp: 9999999999 },
      async () => {
        throw new RepositoryUnavailableError(
          "supabase_not_configured",
          "Not configured",
        );
      },
    );
    expect(unavailable).toMatchObject({
      ok: false,
      status: 503,
      code: "supabase_not_configured",
    });
  });

  it("evaluates live fallback policy explicitly without silent fallback", () => {
    expect(evaluateLiveFallback({ ok: true, allowDemoFallback: true })).toEqual({
      useDemoFallback: false,
    });

    expect(
      evaluateLiveFallback({ ok: false, allowDemoFallback: true }),
    ).toEqual({
      useDemoFallback: true,
      reason: "Live database unreachable. Showing browser demo data.",
    });

    expect(
      evaluateLiveFallback({ ok: false, allowDemoFallback: false }),
    ).toEqual({
      useDemoFallback: false,
    });

    expect(evaluateLiveFallback(null, true)).toEqual({
      useDemoFallback: true,
      reason: "Live database unreachable. Showing browser demo data.",
    });
  });
});
