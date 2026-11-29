import { describe, expect, it } from "vitest";
import { buildFallbackExplanation } from "./fallback";
import { explainRecommendationWithGemini } from "./gemini";
import {
  ExplainRequestSchema,
  ParseNoteRequestSchema,
  sanitizeParsedNote,
} from "./schemas";

describe("AI schemas, enum filtering, and fallback explainer", () => {
  it("validates note length limits with Zod", () => {
    expect(ParseNoteRequestSchema.safeParse({ note: "short" }).success).toBe(false);
    expect(
      ParseNoteRequestSchema.safeParse({ note: "x".repeat(2001) }).success,
    ).toBe(false);
    expect(
      ParseNoteRequestSchema.safeParse({
        note: "Fictional patient needing respiratory care and oxygen.",
      }).success,
    ).toBe(true);
  });

  it("discards values outside allowed enums in sanitizeParsedNote", () => {
    const result = sanitizeParsedNote({
      departmentId: "pediatrics_invalid",
      departmentEvidence: "needs pediatrics",
      requiredCare: ["oxygen", "laser_scanner", "monitor", "oxygen"],
      careEvidence: [
        { care: "oxygen", quote: "requires wall oxygen" },
        { care: "laser_scanner", quote: "needs laser" },
      ],
      isolation: "biohazard_invalid",
      isolationEvidence: "special room",
      ageGroup: "10-19",
      ageGroupEvidence: "teenager",
    });

    expect(result.departmentId).toBeNull();
    expect(result.departmentEvidence).toBeNull();
    expect(result.requiredCare).toEqual(["oxygen", "monitor"]);
    expect(result.careEvidence).toEqual([
      { care: "oxygen", quote: "requires wall oxygen" },
    ]);
    expect(result.isolation).toBeNull();
    expect(result.isolationEvidence).toBeNull();
    expect(result.ageGroup).toBeNull();
    expect(result.ageGroupEvidence).toBeNull();
  });

  it("preserves valid enum values in sanitizeParsedNote", () => {
    const result = sanitizeParsedNote({
      departmentId: "resp",
      departmentEvidence: "Respiratory ward",
      requiredCare: ["ventilator", "monitor"],
      careEvidence: [{ care: "ventilator", quote: "non-invasive ventilation" }],
      isolation: "droplet",
      isolationEvidence: "droplet precautions",
      ageGroup: "60–69",
      ageGroupEvidence: "69 year old",
    });

    expect(result.departmentId).toBe("resp");
    expect(result.requiredCare).toEqual(["ventilator", "monitor"]);
    expect(result.isolation).toBe("droplet");
    expect(result.ageGroup).toBe("60–69");
  });

  it("builds a 3 to 5 sentence fallback explanation from factors", () => {
    const payload = ExplainRequestSchema.parse({
      bedCode: "CCU-301",
      departmentName: "Cardiac Care Unit",
      recommendation: {
        bedId: "bed-ccu-301",
        patientId: "DP-1002",
        score: 88,
        confidence: "Strong match",
        warnings: ["Ready in ~25 min (housekeeping turnover)."],
        factors: [
          {
            label: "Department match",
            kind: "score",
            status: "met",
            points: 30,
            maxPoints: 30,
            detail: "Matches preferred department.",
          },
          {
            label: "Availability by urgency",
            kind: "score",
            status: "partial",
            points: 10,
            maxPoints: 25,
            detail: "Cleaning turnover.",
          },
        ],
      },
      excludedReasons: ["Bed ICU-301 is currently occupied."],
    });

    const text = buildFallbackExplanation(payload);
    expect(text).toContain("CCU-301");
    expect(text).toContain("88 out of 100");
    expect(text).toContain("Ready in ~25 min");
  });

  it("falls back automatically when Gemini is disabled", async () => {
    process.env.GEMINI_ENABLED = "false";
    const result = await explainRecommendationWithGemini({
      bedCode: "MED-201",
      departmentName: "General Medicine",
      recommendation: {
        bedId: "bed-med-201",
        patientId: "DP-1007",
        score: 92,
        confidence: "Strong match",
        warnings: [],
        factors: [
          {
            label: "Department match",
            kind: "score",
            status: "met",
            points: 30,
            maxPoints: 30,
            detail: "Matches preferred department.",
          },
        ],
      },
      excludedReasons: [],
    });

    expect(result.source).toBe("fallback");
    expect(result.explanation).toContain("MED-201");
  });
});
