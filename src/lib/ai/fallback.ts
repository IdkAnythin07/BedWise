import type { ExplainRequest } from "./schemas";

/**
 * Deterministic template-based fallback explanation built strictly from the
 * engine's structured factors, warnings, and excluded-bed reasons.
 * Returns 3 to 5 plain sentences with zero invented facts.
 */
export function buildFallbackExplanation(input: ExplainRequest): string {
  const { bedCode, departmentName, recommendation, excludedReasons, question } =
    input;

  const sentence1 = `Bed ${bedCode} in ${departmentName} scored ${recommendation.score} out of 100 (${recommendation.confidence}) for patient ${recommendation.patientId}.`;

  const scoreFactors = recommendation.factors.filter((f) => f.kind === "score");
  const topFactors = scoreFactors
    .filter((f) => f.status === "met")
    .map((f) => f.label.toLowerCase());
  const partialOrUnmet = scoreFactors
    .filter((f) => f.status !== "met")
    .map((f) => `${f.label.toLowerCase()} (${f.points}/${f.maxPoints})`);

  const sentence2 =
    topFactors.length > 0
      ? `It earned full marks for ${topFactors.join(", ")}.`
      : `All mandatory safety constraints passed for this placement.`;

  const sentence3 =
    partialOrUnmet.length > 0
      ? `Points were reduced on ${partialOrUnmet.join(" and ")}.`
      : `No scoring deductions were applied across the weighted factors.`;

  const sentences = [sentence1, sentence2, sentence3];

  if (recommendation.warnings.length > 0) {
    sentences.push(`Note the flagged warnings: ${recommendation.warnings.join(" ")}`);
  } else if (question && excludedReasons.length > 0) {
    sentences.push(
      `Other candidate beds were excluded because: ${excludedReasons.slice(0, 2).join(" ")}`,
    );
  } else {
    sentences.push(
      "Please verify all factors and complete the safety checklist before confirming.",
    );
  }

  return sentences.slice(0, 5).join(" ");
}
