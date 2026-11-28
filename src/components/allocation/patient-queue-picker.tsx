"use client";

import { useMemo, useState } from "react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  SearchInput,
} from "@/components/ui";
import { formatWaitDuration } from "@/components/dashboard";
import { PriorityBadge } from "@/components/patients";
import { sortPatientQueue } from "@/lib/allocation";
import { cn } from "@/lib/utils";
import type { Patient } from "@/types";

export interface PatientQueuePickerProps {
  patients: Patient[];
  selectedPatientId: string | null;
  onSelect: (patientId: string) => void;
  referenceMs: number;
}

export function PatientQueuePicker({
  patients,
  selectedPatientId,
  onSelect,
  referenceMs,
}: PatientQueuePickerProps) {
  const [query, setQuery] = useState("");

  const orderedPending = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pending = sortPatientQueue(
      patients.filter((p) => p.status === "pending"),
    );
    if (!q) return pending;
    return pending.filter((p) => {
      const hay = `${p.id} ${p.preferredDepartmentId} ${p.isolation} ${p.clinicalSummary}`.toLowerCase();
      return hay.includes(q);
    });
  }, [patients, query]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>1. Select pending patient</CardTitle>
        <CardDescription>
          Ordered by clinical priority, then longest wait time.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <SearchInput
          label="Filter pending patients"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onClear={() => setQuery("")}
        />

        {orderedPending.length === 0 ? (
          <EmptyState
            title="No symptoms of data found."
            description="No pending patients match your search."
          />
        ) : (
          <ul
            role="listbox"
            aria-label="Pending patients"
            className="flex max-h-[28rem] flex-col gap-2.5 overflow-y-auto pr-1"
          >
            {orderedPending.map((patient) => {
              const isSelected = patient.id === selectedPatientId;
              return (
                <li key={patient.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => onSelect(patient.id)}
                    className={cn(
                      "flex min-h-11 w-full flex-col gap-2 rounded-2xl border p-3.5 text-left transition-colors cursor-pointer",
                      isSelected
                        ? "border-brand-primary bg-brand-tint/45 shadow-soft"
                        : "border-border-subtle bg-surface-card hover:bg-surface-subtle/70",
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="tabular-data font-mono text-base font-bold text-ink-primary">
                        {patient.id}
                      </span>
                      <PriorityBadge priority={patient.priority} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                      <span>Dept: {patient.preferredDepartmentId.toUpperCase()}</span>
                      <span>·</span>
                      <span className="tabular-data">
                        Wait {formatWaitDuration(patient.waitingSince, referenceMs)}
                      </span>
                      {patient.isolation !== "none" ? (
                        <Badge variant="warning" className="px-2 py-0.5 text-xs">
                          {patient.isolation}
                        </Badge>
                      ) : null}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
