import type { AlertSeverity, Bed, Patient } from "@/types";

export interface DerivedAlert {
  id: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  departmentId?: string;
}

const SEVERITY_ORDER: Record<AlertSeverity, number> = {
  critical: 1,
  warning: 2,
  info: 3,
};

/**
 * Derive operational alerts directly from live bed and patient state.
 * Sorted critical-first so urgent capacity bottlenecks are always visible.
 */
export function deriveOperationalAlerts(
  beds: Bed[],
  patients: Patient[],
  referenceMs: number,
): DerivedAlert[] {
  const alerts: DerivedAlert[] = [];

  // 1. P1 Critical patients waiting > 15 minutes
  const criticalWaiting = patients.filter((p) => {
    if (p.status !== "pending" || p.priority !== "P1") return false;
    const waitMins = (referenceMs - Date.parse(p.waitingSince)) / 60_000;
    return waitMins > 15;
  });

  if (criticalWaiting.length > 0) {
    alerts.push({
      id: "derived-p1-waiting",
      severity: "critical",
      title: `${criticalWaiting.length} critical ${criticalWaiting.length === 1 ? "patient" : "patients"} waiting >15 min`,
      message: `Priority P1 queue (${criticalWaiting.map((p) => p.id).join(", ")}) requires prompt bed verification.`,
    });
  }

  // 2. No airborne-isolation bed free
  const freeAirborne = beds.filter(
    (b) => b.status === "available" && b.supportsIsolation.includes("airborne"),
  );
  if (beds.length > 0 && freeAirborne.length === 0) {
    alerts.push({
      id: "derived-no-airborne",
      severity: "critical",
      title: "No airborne-isolation bed free",
      message:
        "All negative-pressure rooms are currently occupied, cleaning, or out of service.",
      departmentId: "iso",
    });
  }

  // 3. Department > 90% occupied
  const byDept = new Map<
    string,
    { name: string; operational: number; occupied: number }
  >();
  for (const bed of beds) {
    if (bed.status === "out_of_service") continue;
    const entry = byDept.get(bed.departmentId) ?? {
      name: bed.departmentName,
      operational: 0,
      occupied: 0,
    };
    entry.operational += 1;
    if (bed.status === "occupied") entry.occupied += 1;
    byDept.set(bed.departmentId, entry);
  }

  for (const [deptId, stats] of byDept.entries()) {
    if (stats.operational === 0) continue;
    const pct = Math.round((stats.occupied / stats.operational) * 100);
    if (pct >= 90) {
      alerts.push({
        id: `derived-dept-full-${deptId}`,
        severity: pct >= 95 ? "critical" : "warning",
        title: `${stats.name} at ${pct}% occupancy`,
        message: `${stats.occupied} of ${stats.operational} operational beds are occupied.`,
        departmentId: deptId,
      });
    }
  }

  // 4. Cleaning backlog (> 15% of beds in cleaning)
  const cleaningCount = beds.filter((b) => b.status === "cleaning").length;
  if (beds.length > 0 && cleaningCount >= 12) {
    alerts.push({
      id: "derived-cleaning-backlog",
      severity: "warning",
      title: `${cleaningCount} beds in housekeeping turnover`,
      message:
        "Coordinating priority cleaning may unlock additional capacity.",
    });
  }

  return alerts.sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  );
}
