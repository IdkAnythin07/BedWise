import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  type PriorityBadgeVariant,
} from "@/components/ui";
import { sortPatientQueue } from "@/lib/allocation";
import type { Patient, Priority } from "@/types";
import { formatWaitDuration } from "./time-format";

const priorityToBadge: Record<Priority, PriorityBadgeVariant> = {
  P1: "urgent",
  P2: "high",
  P3: "medium",
  P4: "low",
};

const priorityLabel: Record<Priority, string> = {
  P1: "P1 Critical",
  P2: "P2 High",
  P3: "P3 Standard",
  P4: "P4 Routine",
};

export function PendingAdmissions({
  patients,
  referenceMs,
}: {
  patients: Patient[];
  referenceMs: number;
}) {
  const pending = sortPatientQueue(
    patients.filter((p) => p.status === "pending"),
  ).slice(0, 5);

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>Pending admissions</CardTitle>
          <CardDescription>
            Top 5 ordered by clinical priority, then wait time.
          </CardDescription>
        </div>
        <Link
          href="/patients"
          className="inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-brand-primary hover:bg-surface-subtle"
        >
          <span>View all</span>
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </CardHeader>

      <CardContent>
        {pending.length === 0 ? (
          <EmptyState
            title="No symptoms of data found."
            description="No pending admissions are currently waiting in the queue."
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {pending.map((patient) => (
              <li
                key={patient.id}
                className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-surface-subtle/50 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tabular-data font-mono text-base font-semibold text-ink-primary">
                      {patient.id}
                    </span>
                    <Badge variant={priorityToBadge[patient.priority]}>
                      {priorityLabel[patient.priority]}
                    </Badge>
                    {patient.isolation !== "none" ? (
                      <Badge variant="warning">
                        {patient.isolation} isolation
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-sm text-ink-muted">
                    Preferred: {patient.preferredDepartmentId.toUpperCase()} ·
                    Waiting{" "}
                    <span className="tabular-data font-medium text-ink-primary">
                      {formatWaitDuration(patient.waitingSince, referenceMs)}
                    </span>
                  </p>
                </div>

                <Link
                  href={`/allocate?patient=${encodeURIComponent(patient.id)}`}
                  className="inline-flex min-h-11 sm:min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-sm font-medium text-ink-on-primary shadow-soft hover:bg-brand-primary-hover"
                >
                  <span>Find a bed</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
