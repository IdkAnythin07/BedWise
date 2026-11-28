import { describe, expect, it } from "vitest";
import { createDemoDataset } from "@/data/demo";
import type { Bed, Patient } from "@/types";
import {
  evaluateHardConstraints,
  recommendBeds,
  sortPatientQueue,
} from "./engine";

function makeBed(overrides: Partial<Bed> = {}): Bed {
  return {
    id: "bed-ccu-301",
    code: "CCU-301",
    departmentId: "ccu",
    departmentName: "Cardiac Care Unit",
    room: "3B-01",
    status: "available",
    features: ["monitor", "oxygen"],
    supportsIsolation: ["none", "contact"],
    updatedAt: "2026-11-28T14:00:00.000Z",
    ...overrides,
  };
}

function makePatient(overrides: Partial<Patient> = {}): Patient {
  return {
    id: "DP-9001",
    ageGroup: "60–69",
    priority: "P2",
    preferredDepartmentId: "ccu",
    isolation: "none",
    requiredCare: ["monitor", "oxygen"],
    status: "pending",
    waitingSince: "2026-11-28T13:00:00.000Z",
    clinicalSummary: "Test patient.",
    ...overrides,
  };
}

describe("allocation engine", () => {
  it("never violates hard constraints and records exclusion reasons", () => {
    const patient = makePatient({
      isolation: "airborne",
      requiredCare: ["monitor", "ventilator", "negative_pressure"],
    });

    const outOfService = makeBed({
      id: "bed-1",
      code: "ICU-301",
      status: "out_of_service",
      features: ["monitor", "ventilator", "negative_pressure"],
      supportsIsolation: ["none", "airborne"],
    });
    const occupied = makeBed({
      id: "bed-2",
      code: "ICU-302",
      status: "occupied",
      features: ["monitor", "ventilator", "negative_pressure"],
      supportsIsolation: ["none", "airborne"],
    });
    const wrongIsolation = makeBed({
      id: "bed-3",
      code: "ICU-303",
      status: "available",
      features: ["monitor", "ventilator"],
      supportsIsolation: ["none", "contact"],
    });
    const missingEquipment = makeBed({
      id: "bed-4",
      code: "ISO-501",
      status: "available",
      features: ["monitor", "negative_pressure"],
      supportsIsolation: ["none", "airborne"],
    });
    const valid = makeBed({
      id: "bed-5",
      code: "ICU-305",
      departmentId: "icu",
      departmentName: "Intensive Care Unit",
      status: "available",
      features: ["monitor", "ventilator", "negative_pressure"],
      supportsIsolation: ["none", "contact", "droplet", "airborne"],
    });

    expect(evaluateHardConstraints(patient, outOfService).passed).toBe(false);
    expect(evaluateHardConstraints(patient, occupied).passed).toBe(false);
    expect(evaluateHardConstraints(patient, wrongIsolation).passed).toBe(false);
    expect(evaluateHardConstraints(patient, missingEquipment).passed).toBe(false);
    expect(evaluateHardConstraints(patient, valid).passed).toBe(true);

    const result = recommendBeds(
      patient,
      [outOfService, occupied, wrongIsolation, missingEquipment, valid],
      5,
    );
    expect(result.matched).toBe(true);
    if (result.matched) {
      expect(result.excludedCount).toBe(4);
      expect(result.recommendations).toHaveLength(1);
      expect(result.recommendations[0].bedId).toBe("bed-5");
    }
  });

  it("ensures factor points sum to the total recommendation score", () => {
    const { beds, patients } = createDemoDataset();
    const pending = patients.filter((p) => p.status === "pending" && p.id !== "DP-1001");

    for (const patient of pending) {
      const result = recommendBeds(patient, beds, 5);
      expect(result.matched).toBe(true);
      if (result.matched) {
        for (const rec of result.recommendations) {
          const factorSum = rec.factors.reduce((sum, f) => sum + f.points, 0);
          expect(factorSum).toBe(rec.score);
          expect(rec.score).toBeGreaterThanOrEqual(0);
          expect(rec.score).toBeLessThanOrEqual(100);
          expect(rec.factors.some((f) => f.kind === "constraint")).toBe(true);
        }
      }
    }
  });

  it("ranks a ready bed above a cleaning bed for P1, while P4 tolerates in-department cleaning", () => {
    const cleaningInDept = makeBed({
      id: "bed-clean",
      code: "CCU-301",
      departmentId: "ccu",
      status: "cleaning",
    });
    const readyOutOfDept = makeBed({
      id: "bed-ready-alt",
      code: "MED-201",
      departmentId: "med",
      departmentName: "General Medicine",
      status: "available",
    });
    const readyInDept = makeBed({
      id: "bed-ready-ccu",
      code: "CCU-302",
      departmentId: "ccu",
      status: "available",
    });

    const p1 = makePatient({ priority: "P1", preferredDepartmentId: "ccu" });
    const p1Result = recommendBeds(p1, [cleaningInDept, readyInDept], 2);
    expect(p1Result.matched).toBe(true);
    if (p1Result.matched) {
      expect(p1Result.recommendations[0].bedId).toBe("bed-ready-ccu");
      const diff =
        p1Result.recommendations[0].score - p1Result.recommendations[1].score;
      expect(diff).toBeGreaterThanOrEqual(20);
    }

    // For P4 Routine, in-department cleaning (30 + 21) beats out-of-department ready (0 + 25)
    const p4 = makePatient({ priority: "P4", preferredDepartmentId: "ccu" });
    const p4Result = recommendBeds(p4, [cleaningInDept, readyOutOfDept], 2);
    expect(p4Result.matched).toBe(true);
    if (p4Result.matched) {
      expect(p4Result.recommendations[0].bedId).toBe("bed-clean");
      expect(p4Result.recommendations[0].warnings.some((w) => w.includes("25 min"))).toBe(true);
    }
  });

  it("returns an explicit NoMatch result when no suitable bed exists", () => {
    const { beds, patients } = createDemoDataset();
    const dp1001 = patients.find((p) => p.id === "DP-1001")!;

    const result = recommendBeds(dp1001, beds, 5);
    expect(result.matched).toBe(false);
    if (!result.matched) {
      expect(result.patientId).toBe("DP-1001");
      expect(result.blockingReasons.length).toBeGreaterThan(0);
      expect(result.nearestAlternatives.length).toBeGreaterThan(0);
    }
  });

  it("produces deterministic output across repeated calls", () => {
    const { beds, patients } = createDemoDataset();
    const dp1002 = patients.find((p) => p.id === "DP-1002")!;

    const first = recommendBeds(dp1002, beds, 5);
    const second = recommendBeds(dp1002, beds, 5);
    expect(first).toEqual(second);
  });

  it("orders patient queue by priority then longest wait time", () => {
    const ordered = sortPatientQueue([
      makePatient({ id: "DP-3", priority: "P3", waitingSince: "2026-11-28T10:00:00.000Z" }),
      makePatient({ id: "DP-1B", priority: "P1", waitingSince: "2026-11-28T12:30:00.000Z" }),
      makePatient({ id: "DP-1A", priority: "P1", waitingSince: "2026-11-28T11:45:00.000Z" }),
      makePatient({ id: "DP-2", priority: "P2", waitingSince: "2026-11-28T09:00:00.000Z" }),
    ]);

    expect(ordered.map((p) => p.id)).toEqual(["DP-1A", "DP-1B", "DP-2", "DP-3"]);
  });
});
