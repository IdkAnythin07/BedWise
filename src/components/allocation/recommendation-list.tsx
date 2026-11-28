"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { BedStatusBadge } from "@/components/beds";
import { motionClasses } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { Bed, Recommendation } from "@/types";

export interface RecommendationListProps {
  recommendations: Recommendation[];
  bedsById: Map<string, Bed>;
  selectedBedId: string | null;
  onSelectBed: (bedId: string) => void;
}

function getConfidenceVariant(confidence: Recommendation["confidence"]) {
  switch (confidence) {
    case "Strong match":
      return "available" as const;
    case "Good match":
      return "info" as const;
    case "Needs review":
      return "warning" as const;
  }
}

export function RecommendationList({
  recommendations,
  bedsById,
  selectedBedId,
  onSelectBed,
}: RecommendationListProps) {
  const [showAll, setShowAll] = useState(false);

  const visible = showAll ? recommendations : recommendations.slice(0, 3);
  const hasMore = recommendations.length > 3;

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>2. Recommended beds</CardTitle>
          <CardDescription>
            Ranked by department fit, equipment, urgency, resource conservation,
            and ward balance.
          </CardDescription>
        </div>
        {hasMore ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAll((prev) => !prev)}
          >
            {showAll ? (
              <>
                <ChevronUp aria-hidden="true" className="h-4 w-4" />
                <span>Show top 3</span>
              </>
            ) : (
              <>
                <ChevronDown aria-hidden="true" className="h-4 w-4" />
                <span>Show more ({recommendations.length - 3})</span>
              </>
            )}
          </Button>
        ) : null}
      </CardHeader>

      <CardContent>
        <ul className="flex flex-col gap-3" role="listbox" aria-label="Recommended beds">
          {visible.map((rec, index) => {
            const bed = bedsById.get(rec.bedId);
            if (!bed) return null;
            const isSelected = rec.bedId === selectedBedId;

            return (
              <li key={rec.bedId}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => onSelectBed(rec.bedId)}
                  className={cn(
                    "flex w-full flex-col gap-3 rounded-2xl border p-4 text-left cursor-pointer",
                    motionClasses.cardHover,
                    isSelected
                      ? "border-brand-primary bg-brand-tint/45 shadow-soft"
                      : "border-border-subtle bg-surface-card hover:bg-surface-subtle/60",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tabular-data inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-ink-on-primary">
                        {index + 1}
                      </span>
                      <span className="tabular-data font-mono text-lg font-bold text-ink-primary">
                        {bed.code}
                      </span>
                      <span className="text-sm text-ink-secondary">
                        {bed.departmentName} · Rm {bed.room}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <BedStatusBadge status={bed.status} />
                      <Badge variant={getConfidenceVariant(rec.confidence)}>
                        {rec.confidence}
                      </Badge>
                      <span className="tabular-data rounded-xl bg-surface-subtle px-2.5 py-1 text-sm font-bold text-brand-primary">
                        {rec.score}/100
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {rec.reasons.map((reason) => (
                      <Badge key={reason} variant="low">
                        {reason}
                      </Badge>
                    ))}
                    {rec.etaMinutes ? (
                      <Badge variant="warning">
                        Ready in ~{rec.etaMinutes} min
                      </Badge>
                    ) : null}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
