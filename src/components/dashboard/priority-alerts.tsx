"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import type { DerivedAlert } from "./derive-alerts";

export function PriorityAlerts({ alerts }: { alerts: DerivedAlert[] }) {
  const [acknowledgedIds, setAcknowledgedIds] = useState<string[]>([]);

  const activeAlerts = alerts.filter((a) => !acknowledgedIds.includes(a.id));
  const criticalCount = activeAlerts.filter(
    (a) => a.severity === "critical",
  ).length;

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>Priority alerts</CardTitle>
          <CardDescription>
            Derived from current bed capacity and pending queue thresholds.
          </CardDescription>
        </div>
        {acknowledgedIds.length > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setAcknowledgedIds([])}
          >
            Restore {acknowledgedIds.length} acknowledged
          </Button>
        ) : null}
      </CardHeader>

      <CardContent>
        {/* Announce only meaningful critical alert status changes */}
        <div className="sr-only" aria-live="polite">
          {criticalCount > 0
            ? `${criticalCount} critical capacity ${criticalCount === 1 ? "alert" : "alerts"} active.`
            : "No critical capacity alerts active."}
        </div>

        {activeAlerts.length === 0 ? (
          <EmptyState
            title="No symptoms of data found."
            description="All derived capacity alerts have been acknowledged."
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {activeAlerts.map((alert) => (
              <li
                key={alert.id}
                className={cn(
                  "flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between",
                  "animate-bedwise-page-enter motion-reduce:animate-none",
                  alert.severity === "critical"
                    ? "border-critical-border bg-critical-bg/55"
                    : alert.severity === "warning"
                      ? "border-warning-border bg-warning-bg/55"
                      : "border-info-border bg-info-bg/55",
                )}
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={alert.severity}>
                      {alert.severity === "critical"
                        ? "Critical"
                        : alert.severity === "warning"
                          ? "Warning"
                          : "Info"}
                    </Badge>
                    <h3 className="text-base font-semibold text-ink-primary">
                      {alert.title}
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {alert.message}
                  </p>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setAcknowledgedIds((prev) => [...prev, alert.id])
                  }
                  className="shrink-0"
                >
                  <Check aria-hidden="true" className="h-4 w-4" />
                  <span>Acknowledge</span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
