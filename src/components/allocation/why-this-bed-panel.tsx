"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MinusCircle,
  Sparkles,
  XCircle,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui";
import { evaluateHardConstraints } from "@/lib/allocation";
import type { Bed, Patient, Recommendation, ScoreFactorStatus } from "@/types";

export interface WhyThisBedPanelProps {
  patient: Patient;
  recommendation: Recommendation;
  bed: Bed;
  allBeds: Bed[];
}

function FactorIcon({ status }: { status: ScoreFactorStatus }) {
  if (status === "met") {
    return (
      <CheckCircle2
        aria-hidden="true"
        className="h-4.5 w-4.5 shrink-0 text-available-icon"
      />
    );
  }
  if (status === "partial") {
    return (
      <MinusCircle
        aria-hidden="true"
        className="h-4.5 w-4.5 shrink-0 text-warning-icon"
      />
    );
  }
  return (
    <XCircle
      aria-hidden="true"
      className="h-4.5 w-4.5 shrink-0 text-critical-icon"
    />
  );
}

export function WhyThisBedPanel({
  patient,
  recommendation,
  bed,
  allBeds,
}: WhyThisBedPanelProps) {
  const [showExcluded, setShowExcluded] = useState(false);
  const [question, setQuestion] = useState("");
  const [explaining, setExplaining] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);
  const [explanationResult, setExplanationResult] = useState<{
    explanation: string;
    source: "gemini" | "fallback";
  } | null>(null);

  const excludedBeds = useMemo(
    () =>
      allBeds
        .filter((b) => b.status !== "occupied")
        .map((b) => ({
          bed: b,
          evalResult: evaluateHardConstraints(patient, b),
        }))
        .filter((item) => !item.evalResult.passed),
    [allBeds, patient],
  );

  async function handleExplain() {
    setExplaining(true);
    setExplainError(null);
    try {
      const response = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bedCode: bed.code,
          departmentName: bed.departmentName,
          recommendation: {
            bedId: recommendation.bedId,
            patientId: recommendation.patientId,
            score: recommendation.score,
            confidence: recommendation.confidence,
            warnings: recommendation.warnings,
            factors: recommendation.factors.map((f) => ({
              label: f.label,
              kind: f.kind,
              status: f.status,
              points: f.points,
              maxPoints: f.maxPoints,
              detail: f.detail,
            })),
          },
          excludedReasons: excludedBeds
            .slice(0, 6)
            .flatMap((item) => item.evalResult.reasons)
            .slice(0, 10),
          question: question.trim() || undefined,
        }),
      });

      if (!response.ok) {
        throw new Error("Could not generate plain-language explanation.");
      }

      const data = (await response.json()) as {
        explanation: string;
        source: "gemini" | "fallback";
      };
      setExplanationResult(data);
    } catch (err) {
      setExplainError(
        err instanceof Error ? err.message : "Explanation request failed.",
      );
    } finally {
      setExplaining(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Why {bed.code}?</CardTitle>
          <Badge variant="info">Score: {recommendation.score} / 100</Badge>
        </div>
        <CardDescription>
          Plain-English constraint checks and weighted scoring factors for{" "}
          {patient.id}.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <section className="flex flex-col gap-3 rounded-2xl border border-border-subtle bg-surface-subtle/60 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <Input
                label="Optional question about this ranking"
                placeholder="e.g. Why not an ICU bed?"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
            </div>
            <Button
              variant="secondary"
              loading={explaining}
              loadingLabel="Taking your pulse..."
              onClick={() => void handleExplain()}
              className="w-full shrink-0 sm:w-auto"
            >
              <Sparkles aria-hidden="true" className="h-4 w-4" />
              <span>Explain in plain language</span>
            </Button>
          </div>

          {explainError ? (
            <p role="alert" className="text-sm font-medium text-critical-ink">
              {explainError}
            </p>
          ) : null}

          {explanationResult ? (
            <div
              aria-live="polite"
              className="flex flex-col gap-2 rounded-xl border border-border-default bg-surface-card p-3.5 animate-bedwise-page-enter motion-reduce:animate-none"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="info">
                  AI-generated. Verify against the factor table
                </Badge>
                <span className="text-xs text-ink-muted">
                  {explanationResult.source === "gemini"
                    ? "Gemini summary"
                    : "Template fallback"}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-ink-primary">
                {explanationResult.explanation}
              </p>
            </div>
          ) : null}
        </section>

        {recommendation.warnings.length > 0 ? (
          <div className="flex flex-col gap-2 rounded-2xl border border-warning-border bg-warning-bg/60 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-warning-ink">
              <AlertTriangle aria-hidden="true" className="h-4 w-4" />
              <span>Warnings to review</span>
            </div>
            <ul className="list-disc pl-5 text-sm text-ink-primary">
              {recommendation.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <ul className="flex flex-col gap-2.5">
          {recommendation.factors.map((factor) => (
            <li
              key={factor.key}
              className="flex items-start justify-between gap-3 rounded-xl border border-border-subtle bg-surface-subtle/50 p-3.5"
            >
              <div className="flex items-start gap-2.5">
                <FactorIcon status={factor.status} />
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-ink-primary">
                    {factor.label}
                  </span>
                  <span className="text-sm text-ink-muted">
                    {factor.detail}
                  </span>
                </div>
              </div>
              {factor.kind === "score" ? (
                <span className="tabular-data shrink-0 text-sm font-semibold text-ink-secondary">
                  {factor.points}/{factor.maxPoints}
                </span>
              ) : (
                <Badge variant="available" className="shrink-0">
                  Pass
                </Badge>
              )}
            </li>
          ))}
        </ul>

        {excludedBeds.length > 0 ? (
          <div className="border-t border-border-subtle pt-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowExcluded((prev) => !prev)}
              aria-expanded={showExcluded}
            >
              {showExcluded ? (
                <>
                  <ChevronUp aria-hidden="true" className="h-4 w-4" />
                  <span>Hide excluded non-occupied beds ({excludedBeds.length})</span>
                </>
              ) : (
                <>
                  <ChevronDown aria-hidden="true" className="h-4 w-4" />
                  <span>Show excluded non-occupied beds ({excludedBeds.length})</span>
                </>
              )}
            </Button>

            {showExcluded ? (
              <ul className="mt-3 flex max-h-60 flex-col gap-2 overflow-y-auto">
                {excludedBeds.slice(0, 12).map(({ bed: exBed, evalResult }) => (
                  <li
                    key={exBed.id}
                    className="rounded-xl border border-border-subtle bg-surface-subtle/40 px-3.5 py-2.5 text-sm"
                  >
                    <span className="tabular-data font-mono font-semibold text-ink-primary">
                      {exBed.code}
                    </span>{" "}
                    <span className="text-ink-muted">
                      — Excluded: {evalResult.reasons.join(" ")}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
