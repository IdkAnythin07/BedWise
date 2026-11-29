import { z } from "zod";
import type { CareRequirement, IsolationType } from "@/types";

export const ALLOWED_DEPARTMENT_IDS = [
  "icu",
  "ccu",
  "ed",
  "neu",
  "med",
  "resp",
  "surg",
  "iso",
] as const;

export const ALLOWED_CARE_REQUIREMENTS = [
  "monitor",
  "oxygen",
  "ventilator",
  "negative_pressure",
  "bariatric",
] as const;

export const ALLOWED_ISOLATION_TYPES = [
  "none",
  "contact",
  "droplet",
  "airborne",
] as const;

export const ALLOWED_AGE_GROUPS = [
  "20–29",
  "30–39",
  "40–49",
  "50–59",
  "60–69",
  "70–79",
  "80+",
] as const;

export const ExplainFactorSchema = z.object({
  label: z.string().max(80),
  kind: z.enum(["constraint", "score"]),
  status: z.enum(["met", "partial", "unmet"]),
  points: z.number().min(0).max(100),
  maxPoints: z.number().min(0).max(100),
  detail: z.string().max(240),
});

export const ExplainRequestSchema = z.object({
  bedCode: z.string().min(1).max(32),
  departmentName: z.string().min(1).max(80),
  recommendation: z.object({
    bedId: z.string().min(1).max(64),
    patientId: z.string().min(1).max(32),
    score: z.number().min(0).max(100),
    confidence: z.enum(["Strong match", "Good match", "Needs review"]),
    warnings: z.array(z.string().max(240)).max(10),
    factors: z.array(ExplainFactorSchema).max(20),
  }),
  excludedReasons: z.array(z.string().max(240)).max(10).optional().default([]),
  question: z.string().trim().max(300).optional(),
});

export type ExplainRequest = z.infer<typeof ExplainRequestSchema>;

export const ParseNoteRequestSchema = z.object({
  note: z
    .string()
    .trim()
    .min(10, "Please enter at least 10 characters of a fictional admission note.")
    .max(2000, "Admission note must be 2,000 characters or fewer."),
});

const RawParsedNoteSchema = z.object({
  departmentId: z.string().nullable().optional(),
  departmentEvidence: z.string().max(300).nullable().optional(),
  requiredCare: z.array(z.string()).optional().default([]),
  careEvidence: z
    .array(
      z.object({
        care: z.string(),
        quote: z.string().max(300),
      }),
    )
    .optional()
    .default([]),
  isolation: z.string().nullable().optional(),
  isolationEvidence: z.string().max(300).nullable().optional(),
  ageGroup: z.string().nullable().optional(),
  ageGroupEvidence: z.string().max(300).nullable().optional(),
});

export interface SanitizedParsedNote {
  departmentId: (typeof ALLOWED_DEPARTMENT_IDS)[number] | null;
  departmentEvidence: string | null;
  requiredCare: CareRequirement[];
  careEvidence: Array<{ care: CareRequirement; quote: string }>;
  isolation: IsolationType | null;
  isolationEvidence: string | null;
  ageGroup: (typeof ALLOWED_AGE_GROUPS)[number] | null;
  ageGroupEvidence: string | null;
}

const deptSet = new Set<string>(ALLOWED_DEPARTMENT_IDS);
const careSet = new Set<string>(ALLOWED_CARE_REQUIREMENTS);
const isoSet = new Set<string>(ALLOWED_ISOLATION_TYPES);
const ageSet = new Set<string>(ALLOWED_AGE_GROUPS);

/**
 * Validate raw model JSON with Zod and discard any values outside
 * BedWise's allowed domain enums. Never extracts priority.
 */
export function sanitizeParsedNote(raw: unknown): SanitizedParsedNote {
  const parsed = RawParsedNoteSchema.parse(raw);

  const departmentId =
    parsed.departmentId && deptSet.has(parsed.departmentId)
      ? (parsed.departmentId as (typeof ALLOWED_DEPARTMENT_IDS)[number])
      : null;

  const requiredCare = Array.from(
    new Set(
      parsed.requiredCare.filter((c): c is CareRequirement => careSet.has(c)),
    ),
  );

  const careEvidence = parsed.careEvidence
    .filter((item): item is { care: CareRequirement; quote: string } =>
      careSet.has(item.care),
    )
    .slice(0, 5);

  const isolation =
    parsed.isolation && isoSet.has(parsed.isolation)
      ? (parsed.isolation as IsolationType)
      : null;

  const ageGroup =
    parsed.ageGroup && ageSet.has(parsed.ageGroup)
      ? (parsed.ageGroup as (typeof ALLOWED_AGE_GROUPS)[number])
      : null;

  return {
    departmentId,
    departmentEvidence: departmentId ? (parsed.departmentEvidence ?? null) : null,
    requiredCare,
    careEvidence,
    isolation,
    isolationEvidence: isolation ? (parsed.isolationEvidence ?? null) : null,
    ageGroup,
    ageGroupEvidence: ageGroup ? (parsed.ageGroupEvidence ?? null) : null,
  };
}
