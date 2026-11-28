export type Priority = "P1" | "P2" | "P3" | "P4";

export type IsolationType = "none" | "contact" | "droplet" | "airborne";

export type BedStatus =
  | "available"
  | "occupied"
  | "cleaning"
  | "reserved"
  | "out_of_service";

export type CareRequirement =
  | "monitor"
  | "oxygen"
  | "ventilator"
  | "negative_pressure"
  | "bariatric";

export interface Department {
  id: string;
  code: string;
  name: string;
  floor: number;
  wing: string;
}

export interface Bed {
  id: string;
  code: string;
  departmentId: string;
  departmentName: string;
  room: string;
  status: BedStatus;
  features: CareRequirement[];
  supportsIsolation: IsolationType[];
  assignedPatientId?: string;
  updatedAt: string;
}

export type PatientStatus = "pending" | "admitted" | "discharged";

export interface Patient {
  /** Pseudonymous ID only (e.g. DP-1042). Never store real names. */
  id: string;
  ageGroup: string;
  priority: Priority;
  preferredDepartmentId: string;
  isolation: IsolationType;
  requiredCare: CareRequirement[];
  status: PatientStatus;
  assignedBedId?: string;
  waitingSince: string;
  clinicalSummary: string;
}

export type ScoreFactorStatus = "met" | "partial" | "unmet";

export interface ScoreFactor {
  key: string;
  label: string;
  kind: "constraint" | "score";
  status: ScoreFactorStatus;
  points: number;
  maxPoints: number;
  met: boolean;
  detail: string;
}

export type RecommendationConfidence =
  | "Strong match"
  | "Good match"
  | "Needs review";

export interface Recommendation {
  bedId: string;
  patientId: string;
  score: number;
  confidence: RecommendationConfidence;
  suitable: boolean;
  etaMinutes?: number;
  reasons: string[];
  warnings: string[];
  factors: ScoreFactor[];
}

export interface AlternativeBedHint {
  bedId: string;
  bedCode: string;
  departmentName: string;
  status: BedStatus;
  etaMinutes?: number;
  missingRequirements: string[];
}

export interface NoMatchResult {
  matched: false;
  patientId: string;
  excludedCount: number;
  blockingReasons: string[];
  nearestAlternatives: AlternativeBedHint[];
  soonestEtaMinutes?: number;
}

export interface MatchResult {
  matched: true;
  patientId: string;
  excludedCount: number;
  recommendations: Recommendation[];
}

export type AllocationQueryResult = MatchResult | NoMatchResult;

export interface Allocation {
  id: string;
  patientId: string;
  bedId: string;
  departmentId: string;
  confirmedBy: string;
  confirmedAt: string;
  notes?: string;
  recommendationScore?: number;
}

export type AlertSeverity = "info" | "warning" | "critical";

export interface Alert {
  id: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  departmentId?: string;
  createdAt: string;
  acknowledged: boolean;
}

export type ActivityEventType =
  | "allocation_confirmed"
  | "bed_released"
  | "cleaning_completed"
  | "cleaning_started"
  | "patient_queued"
  | "alert_triggered";

export interface ActivityEvent {
  id: string;
  type: ActivityEventType;
  summary: string;
  actor: string;
  timestamp: string;
  patientId?: string;
  bedId?: string;
  departmentId?: string;
}

export interface AllocateInput {
  patientId: string;
  bedId: string;
  confirmedBy: string;
  notes?: string;
  recommendationScore?: number;
}

export interface ReleaseInput {
  bedId: string;
  nextStatus?: "cleaning" | "available";
  actor?: string;
}

export interface CreatePatientInput {
  id: string;
  ageGroup: string;
  priority: Priority;
  preferredDepartmentId: string;
  isolation: IsolationType;
  requiredCare: CareRequirement[];
  clinicalSummary: string;
}
