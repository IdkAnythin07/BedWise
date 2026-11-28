import { AlertTriangle, Clock, ShieldAlert } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import type { NoMatchResult } from "@/types";

export function NoMatchPanel({ result }: { result: NoMatchResult }) {
  return (
    <Card className="border-critical-border bg-critical-bg/45">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="critical" icon={ShieldAlert}>
            No suitable bed available
          </Badge>
          {typeof result.soonestEtaMinutes === "number" ? (
            <Badge variant="warning" icon={Clock}>
              Soonest alternative ETA: ~{result.soonestEtaMinutes} min
            </Badge>
          ) : null}
        </div>
        <CardTitle className="mt-2">
          Cannot safely match {result.patientId} right now
        </CardTitle>
        <CardDescription>
          All {result.excludedCount} beds failed one or more mandatory safety
          constraints. BedWise will never force an unsafe match.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <section>
          <h3 className="text-sm font-semibold text-critical-ink">
            Blocking reasons
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-primary">
            {result.blockingReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </section>

        {result.nearestAlternatives.length > 0 ? (
          <section>
            <h3 className="text-sm font-semibold text-ink-secondary">
              Nearest alternatives &amp; missing requirements
            </h3>
            <ul className="mt-2 flex flex-col gap-2.5">
              {result.nearestAlternatives.map((alt) => (
                <li
                  key={alt.bedId}
                  className="flex flex-col gap-1.5 rounded-xl border border-border-subtle bg-surface-card p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="tabular-data font-mono text-sm font-bold text-ink-primary">
                      {alt.bedCode} · {alt.departmentName}
                    </span>
                    <Badge variant="info">
                      {alt.etaMinutes !== undefined
                        ? `~${alt.etaMinutes} min`
                        : alt.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {alt.missingRequirements.join(" · ")}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="flex items-start gap-2.5 rounded-xl border border-warning-border bg-warning-bg/70 p-3.5 text-sm text-ink-primary">
          <AlertTriangle
            aria-hidden="true"
            className="mt-0.5 h-4.5 w-4.5 shrink-0 text-warning-icon"
          />
          <p>
            <strong>Recommended escalation:</strong> Contact the Bed
            Coordinator or Infection Control lead to prioritize housekeeping
            turnover on a negative-pressure room or arrange an inter-facility
            transfer.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
