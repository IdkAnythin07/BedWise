import type { CareRequirement, Priority } from "@/types";

/**
 * Weighted scoring configuration (totals 100 points).
 * Adjust weights here to tune decision-support ranking; all factors remain
 * visible and explained in plain English to staff.
 */
export const ALLOCATION_WEIGHTS = {
  /** Exact match with the patient's preferred department. */
  departmentMatch: 30,
  /** All required clinical equipment and care capabilities present. */
  careRequirementFit: 25,
  /** Bed readiness weighted by patient urgency (P1 strongly prefers ready-now). */
  availabilityByUrgency: 25,
  /** Avoids tying up scarce isolation/ventilator/bariatric beds unnecessarily. */
  resourceConservation: 10,
  /** Prefers departments with lower current occupancy to balance ward load. */
  wardLoadBalance: 10,
} as const;

export const PRIORITY_RANK: Record<Priority, number> = {
  P1: 1,
  P2: 2,
  P3: 3,
  P4: 4,
};

export const STATUS_ETA_MINUTES = {
  available: 0,
  cleaning: 25,
  reserved: 45,
} as const;

/**
 * Points awarded out of `availabilityByUrgency` (25) by bed status and priority.
 * P1 Critical strongly favours beds ready now; P4 Routine tolerates cleaning ETA.
 */
export const URGENCY_AVAILABILITY_POINTS: Record<
  "available" | "cleaning" | "reserved",
  Record<Priority, number>
> = {
  available: { P1: 25, P2: 25, P3: 25, P4: 25 },
  cleaning: { P1: 4, P2: 10, P3: 16, P4: 21 },
  reserved: { P1: 2, P2: 6, P3: 12, P4: 16 },
};

export const CONFIDENCE_THRESHOLDS = {
  strong: 80,
  good: 60,
} as const;

export const CARE_REQUIREMENT_LABELS: Record<CareRequirement, string> = {
  monitor: "cardiac/vital monitor",
  oxygen: "wall oxygen",
  ventilator: "ventilator",
  negative_pressure: "negative-pressure room",
  bariatric: "bariatric-rated bed",
};
