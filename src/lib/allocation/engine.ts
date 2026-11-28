import type {
  AllocationQueryResult,
  AlternativeBedHint,
  Bed,
  Patient,
  Recommendation,
  RecommendationConfidence,
  ScoreFactor,
} from "@/types";
import {
  ALLOCATION_WEIGHTS,
  CARE_REQUIREMENT_LABELS,
  CONFIDENCE_THRESHOLDS,
  PRIORITY_RANK,
  STATUS_ETA_MINUTES,
  URGENCY_AVAILABILITY_POINTS,
} from "./config";

export interface ConstraintEvaluation {
  passed: boolean;
  reasons: string[];
  checks: ScoreFactor[];
}

/**
 * Check hard constraints for a patient–bed pair.
 * A bed failing any hard constraint is excluded with the exact reason recorded.
 */
export function evaluateHardConstraints(
  patient: Patient,
  bed: Bed,
): ConstraintEvaluation {
  const reasons: string[] = [];
  const checks: ScoreFactor[] = [];

  // 1. Operational status (not out_of_service and not occupied)
  const isOperational =
    bed.status !== "out_of_service" && bed.status !== "occupied";
  if (!isOperational) {
    reasons.push(
      bed.status === "out_of_service"
        ? `Bed ${bed.code} is out of service.`
        : `Bed ${bed.code} is currently occupied.`,
    );
  }
  checks.push({
    key: "constraint-status",
    label: "Operational availability",
    kind: "constraint",
    status: isOperational ? "met" : "unmet",
    points: 0,
    maxPoints: 0,
    detail: isOperational
      ? `Status: ${bed.status} ✓`
      : `Status: ${bed.status} (unavailable)`,
  });

  // 2. Isolation capability
  const isolationMet = bed.supportsIsolation.includes(patient.isolation);
  if (!isolationMet) {
    reasons.push(
      `Isolation: ${patient.isolation} required, bed ${bed.code} supports ${bed.supportsIsolation.join(", ")}.`,
    );
  }
  const isolationDetail =
    patient.isolation === "none"
      ? "Isolation: standard room sufficient ✓"
      : isolationMet
        ? patient.isolation === "airborne"
          ? "Isolation: airborne required, bed has negative-pressure room ✓"
          : `Isolation: ${patient.isolation} required, supported by bed ✓`
        : `Isolation: ${patient.isolation} required, not supported`;

  checks.push({
    key: "constraint-isolation",
    label: "Isolation capability",
    kind: "constraint",
    status: isolationMet ? "met" : "unmet",
    points: 0,
    maxPoints: 0,
    detail: isolationDetail,
  });

  // 3. Required equipment / care capabilities
  const missingCare = patient.requiredCare.filter(
    (req) => !bed.features.includes(req),
  );
  const equipmentMet = missingCare.length === 0;
  if (!equipmentMet) {
    const missingLabels = missingCare.map((c) => CARE_REQUIREMENT_LABELS[c]);
    reasons.push(
      `Missing required equipment on ${bed.code}: ${missingLabels.join(", ")}.`,
    );
  }
  checks.push({
    key: "constraint-equipment",
    label: "Required equipment",
    kind: "constraint",
    status: equipmentMet ? "met" : "unmet",
    points: 0,
    maxPoints: 0,
    detail: equipmentMet
      ? patient.requiredCare.length === 0
        ? "No special equipment required ✓"
        : `All required equipment present (${patient.requiredCare.map((c) => CARE_REQUIREMENT_LABELS[c]).join(", ")}) ✓`
      : `Missing: ${missingCare.map((c) => CARE_REQUIREMENT_LABELS[c]).join(", ")}`,
  });

  return {
    passed: reasons.length === 0,
    reasons,
    checks,
  };
}

function getConfidenceLabel(score: number): RecommendationConfidence {
  if (score >= CONFIDENCE_THRESHOLDS.strong) return "Strong match";
  if (score >= CONFIDENCE_THRESHOLDS.good) return "Good match";
  return "Needs review";
}

/** Build a per-department occupancy ratio map once per recommendBeds call. */
function buildOccupancyMap(allBeds: Bed[]): Map<string, number> {
  const totals = new Map<string, number>();
  const occupied = new Map<string, number>();
  for (const b of allBeds) {
    if (b.status === "out_of_service") continue;
    totals.set(b.departmentId, (totals.get(b.departmentId) ?? 0) + 1);
    if (b.status === "occupied") {
      occupied.set(b.departmentId, (occupied.get(b.departmentId) ?? 0) + 1);
    }
  }
  const ratios = new Map<string, number>();
  for (const [deptId, total] of totals) {
    ratios.set(deptId, (occupied.get(deptId) ?? 0) / total);
  }
  return ratios;
}

/**
 * Score an eligible bed (0–100) across the five weighted factors and return
 * a transparent, plain-English Recommendation.
 */
export function scoreBed(
  patient: Patient,
  bed: Bed,
  allBeds: Bed[],
  constraintChecks?: ScoreFactor[],
  occupancyMap?: Map<string, number>,
): Recommendation {
  const checks =
    constraintChecks ?? evaluateHardConstraints(patient, bed).checks;
  const warnings: string[] = [];
  const reasons: string[] = [];

  // 1. Department match (30)
  const isPreferredDept = bed.departmentId === patient.preferredDepartmentId;
  const deptPoints = isPreferredDept ? ALLOCATION_WEIGHTS.departmentMatch : 0;
  if (!isPreferredDept) {
    warnings.push("Out-of-department bed: needs clinical sign-off.");
  } else {
    reasons.push(`In preferred department (${bed.departmentName}).`);
  }
  const deptFactor: ScoreFactor = {
    key: "department-match",
    label: "Department match",
    kind: "score",
    status: isPreferredDept ? "met" : "unmet",
    points: deptPoints,
    maxPoints: ALLOCATION_WEIGHTS.departmentMatch,
    detail: isPreferredDept
      ? `Matches preferred department (${bed.departmentName}).`
      : `Located in ${bed.departmentName} (preferred: ${patient.preferredDepartmentId.toUpperCase()}).`,
  };

  // 2. Care-requirement fit (25)
  const carePoints = ALLOCATION_WEIGHTS.careRequirementFit;
  const careFactor: ScoreFactor = {
    key: "care-fit",
    label: "Care-requirement fit",
    kind: "score",
    status: "met",
    points: carePoints,
    maxPoints: ALLOCATION_WEIGHTS.careRequirementFit,
    detail:
      patient.requiredCare.length > 0
        ? `Supports all ${patient.requiredCare.length} required care capabilities.`
        : "Standard care capabilities satisfied.",
  };

  // 3. Availability weighted by urgency (25)
  const readyStatus =
    bed.status === "cleaning" || bed.status === "reserved"
      ? bed.status
      : "available";
  const etaMinutes = STATUS_ETA_MINUTES[readyStatus];
  const availabilityPoints =
    URGENCY_AVAILABILITY_POINTS[readyStatus][patient.priority];

  if (readyStatus === "cleaning") {
    warnings.push(`Ready in ~${etaMinutes} min (housekeeping turnover).`);
  } else if (readyStatus === "reserved") {
    warnings.push(
      `Currently reserved (estimated release ~${etaMinutes} min): verify before assigning.`,
    );
  } else {
    reasons.push("Ready for immediate occupancy.");
  }

  const availabilityFactor: ScoreFactor = {
    key: "availability-urgency",
    label: "Availability by urgency",
    kind: "score",
    status: readyStatus === "available" ? "met" : "partial",
    points: availabilityPoints,
    maxPoints: ALLOCATION_WEIGHTS.availabilityByUrgency,
    detail:
      readyStatus === "available"
        ? `Ready immediately for ${patient.priority} priority.`
        : `Bed is ${readyStatus} (ready in ~${etaMinutes} min) for ${patient.priority} priority.`,
  };

  // 4. Resource conservation (10)
  let conservationPoints: number = ALLOCATION_WEIGHTS.resourceConservation;
  const overProvisioned: string[] = [];

  if (
    bed.features.includes("negative_pressure") &&
    patient.isolation !== "airborne" &&
    !patient.requiredCare.includes("negative_pressure")
  ) {
    conservationPoints -= 5;
    overProvisioned.push("negative-pressure room");
  }
  if (
    bed.features.includes("ventilator") &&
    !patient.requiredCare.includes("ventilator")
  ) {
    conservationPoints -= 3;
    overProvisioned.push("ventilator");
  }
  if (
    bed.features.includes("bariatric") &&
    !patient.requiredCare.includes("bariatric")
  ) {
    conservationPoints -= 2;
    overProvisioned.push("bariatric bed");
  }
  conservationPoints = Math.max(0, conservationPoints);

  const conservationFactor: ScoreFactor = {
    key: "resource-conservation",
    label: "Resource conservation",
    kind: "score",
    status:
      conservationPoints === ALLOCATION_WEIGHTS.resourceConservation
        ? "met"
        : conservationPoints > 0
          ? "partial"
          : "unmet",
    points: conservationPoints,
    maxPoints: ALLOCATION_WEIGHTS.resourceConservation,
    detail:
      overProvisioned.length === 0
        ? "Right-sized equipment without tying up scarce isolation/ICU assets."
        : `Reserves scarce ${overProvisioned.join(", ")} not needed by this patient.`,
  };

  // 5. Ward load balance (10) — use pre-built occupancy map when available
  const occupancyRatio =
    (occupancyMap ?? buildOccupancyMap(allBeds)).get(bed.departmentId) ?? 0;
  const loadPoints = Math.max(
    0,
    Math.min(
      ALLOCATION_WEIGHTS.wardLoadBalance,
      Math.round((1 - occupancyRatio) * ALLOCATION_WEIGHTS.wardLoadBalance),
    ),
  );
  const occupancyPct = Math.round(occupancyRatio * 100);
  const loadFactor: ScoreFactor = {
    key: "ward-load-balance",
    label: "Ward load balance",
    kind: "score",
    status: loadPoints >= 7 ? "met" : loadPoints >= 3 ? "partial" : "unmet",
    points: loadPoints,
    maxPoints: ALLOCATION_WEIGHTS.wardLoadBalance,
    detail: `${bed.departmentName} is currently at ${occupancyPct}% occupancy.`,
  };

  const scoreFactors: ScoreFactor[] = [
    deptFactor,
    careFactor,
    availabilityFactor,
    conservationFactor,
    loadFactor,
  ];
  const score = scoreFactors.reduce((sum, f) => sum + f.points, 0);

  return {
    bedId: bed.id,
    patientId: patient.id,
    score,
    confidence: getConfidenceLabel(score),
    suitable: true,
    etaMinutes: etaMinutes > 0 ? etaMinutes : undefined,
    reasons,
    warnings,
    factors: [...checks, ...scoreFactors],
  };
}

function buildNoMatchResult(
  patient: Patient,
  beds: Bed[],
  excludedReasons: string[],
): AllocationQueryResult {
  const uniqueReasons = Array.from(new Set(excludedReasons)).slice(0, 6);

  const candidateBeds = beds.filter((b) => b.status !== "out_of_service");
  const alternatives: AlternativeBedHint[] = candidateBeds
    .map((bed) => {
      const missing: string[] = [];
      if (bed.status === "occupied") {
        missing.push("Currently occupied");
      }
      if (!bed.supportsIsolation.includes(patient.isolation)) {
        missing.push(`Lacks ${patient.isolation} isolation`);
      }
      for (const req of patient.requiredCare) {
        if (!bed.features.includes(req)) {
          missing.push(`Missing ${CARE_REQUIREMENT_LABELS[req]}`);
        }
      }

      const etaMinutes =
        bed.status === "cleaning"
          ? STATUS_ETA_MINUTES.cleaning
          : bed.status === "reserved"
            ? STATUS_ETA_MINUTES.reserved
            : bed.status === "available"
              ? 0
              : undefined;

      return {
        bedId: bed.id,
        bedCode: bed.code,
        departmentName: bed.departmentName,
        status: bed.status,
        etaMinutes,
        missingRequirements: missing,
      };
    })
    .sort((a, b) => {
      if (a.missingRequirements.length !== b.missingRequirements.length) {
        return a.missingRequirements.length - b.missingRequirements.length;
      }
      const etaA = a.etaMinutes ?? Number.MAX_SAFE_INTEGER;
      const etaB = b.etaMinutes ?? Number.MAX_SAFE_INTEGER;
      if (etaA !== etaB) return etaA - etaB;
      return a.bedCode.localeCompare(b.bedCode);
    })
    .slice(0, 3);

  const etas = alternatives
    .map((a) => a.etaMinutes)
    .filter((eta): eta is number => typeof eta === "number");

  return {
    matched: false,
    patientId: patient.id,
    excludedCount: beds.length,
    blockingReasons:
      uniqueReasons.length > 0
        ? uniqueReasons
        : ["No eligible beds satisfy all clinical requirements."],
    nearestAlternatives: alternatives,
    soonestEtaMinutes: etas.length > 0 ? Math.min(...etas) : undefined,
  };
}

/**
 * Recommend the top N suitable beds for a patient, or return an explicit
 * NoMatch result with blocking reasons and nearest alternatives.
 */
export function recommendBeds(
  patient: Patient,
  beds: Bed[],
  topN = 5,
): AllocationQueryResult {
  const eligible: Recommendation[] = [];
  const excludedReasons: string[] = [];
  let excludedCount = 0;

  const bedById = new Map(beds.map((b) => [b.id, b]));
  // Build occupancy map once — avoids O(N×D) repeated .filter calls in scoreBed
  const occupancyMap = buildOccupancyMap(beds);

  for (const bed of beds) {
    const constraint = evaluateHardConstraints(patient, bed);
    if (!constraint.passed) {
      excludedCount += 1;
      excludedReasons.push(...constraint.reasons);
      continue;
    }

    eligible.push(scoreBed(patient, bed, beds, constraint.checks, occupancyMap));
  }

  if (eligible.length === 0) {
    return buildNoMatchResult(patient, beds, excludedReasons);
  }

  eligible.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const bedA = bedById.get(a.bedId);
    const bedB = bedById.get(b.bedId);
    const readyA = bedA?.status === "available" ? 0 : 1;
    const readyB = bedB?.status === "available" ? 0 : 1;
    if (readyA !== readyB) return readyA - readyB;
    return (bedA?.code ?? a.bedId).localeCompare(bedB?.code ?? b.bedId);
  });

  return {
    matched: true,
    patientId: patient.id,
    excludedCount,
    recommendations: eligible.slice(0, Math.max(1, topN)),
  };
}

/**
 * Deterministically order a patient queue by clinical priority (P1 first),
 * then longest waiting time (`waitingSince` ascending), then pseudonymous ID.
 */
export function sortPatientQueue(patients: Patient[]): Patient[] {
  return [...patients].sort((a, b) => {
    const rankDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (rankDiff !== 0) return rankDiff;

    const waitA = Date.parse(a.waitingSince);
    const waitB = Date.parse(b.waitingSince);
    if (waitA !== waitB) return waitA - waitB;

    return a.id.localeCompare(b.id);
  });
}
