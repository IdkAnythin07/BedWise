"use client";

import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  SearchInput,
  Select,
  Skeleton,
} from "@/components/ui";
import { formatWaitDuration } from "@/components/dashboard";
import { DEMO_DEPARTMENTS } from "@/data/demo";
import { sortPatientQueue } from "@/lib/allocation";
import { usePatients } from "@/lib/data";
import { useFilters } from "@/lib/utils";
import type { Patient } from "@/types";
import { NewAdmissionDialog } from "./new-admission-dialog";
import { PatientStatusBadge, PriorityBadge } from "./patient-badges";
import { PatientDetailDrawer } from "./patient-detail-drawer";

const PATIENT_FILTER_DEFAULTS = {
  q: "",
  priority: "all",
  department: "all",
  status: "all",
  sort: "priority",
};

const PATIENT_FILTER_LABELS = {
  q: "Search",
  priority: "Priority",
  department: "Department",
  status: "Status",
  sort: "Sort",
};

export function PatientsView() {
  const patientsQuery = usePatients();
  const {
    filters,
    setFilter,
    clearFilter,
    resetFilters,
    activeChips,
  } = useFilters({
    defaults: PATIENT_FILTER_DEFAULTS,
    labels: PATIENT_FILTER_LABELS,
  });

  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [referenceMs, setReferenceMs] = useState<number>(() =>
    Date.parse("2026-11-28T14:00:00.000Z"),
  );

  useEffect(() => {
    const id = requestAnimationFrame(() => setReferenceMs(Date.now()));
    return () => cancelAnimationFrame(id);
  }, [patientsQuery.data]);

  const visibleChips = activeChips.filter((chip) => chip.key !== "sort");

  const filteredPatients = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    const filtered = patientsQuery.data.filter((p) => {
      if (filters.priority !== "all" && p.priority !== filters.priority) {
        return false;
      }
      if (
        filters.department !== "all" &&
        p.preferredDepartmentId !== filters.department
      ) {
        return false;
      }
      if (filters.status !== "all" && p.status !== filters.status) {
        return false;
      }
      if (q) {
        const haystack = `${p.id} ${p.preferredDepartmentId} ${p.clinicalSummary} ${p.isolation}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (filters.sort === "wait") {
      return [...filtered].sort(
        (a, b) => Date.parse(a.waitingSince) - Date.parse(b.waitingSince),
      );
    }

    return sortPatientQueue(filtered);
  }, [filters, patientsQuery.data]);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
            Patients Queue
          </h1>
          <p className="mt-1 text-base text-ink-muted">
            Pseudonymous admission requests and active inpatient placements.
          </p>
        </div>

        <NewAdmissionDialog />
      </header>

      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
            <SearchInput
              label="Search patients"
              value={filters.q}
              onChange={(e) => setFilter("q", e.target.value)}
              onClear={() => clearFilter("q")}
            />

            <Select
              label="Priority"
              value={filters.priority}
              onChange={(e) => setFilter("priority", e.target.value)}
              options={[
                { value: "all", label: "All priorities" },
                { value: "P1", label: "P1 Critical" },
                { value: "P2", label: "P2 High" },
                { value: "P3", label: "P3 Standard" },
                { value: "P4", label: "P4 Routine" },
              ]}
            />

            <Select
              label="Department"
              value={filters.department}
              onChange={(e) => setFilter("department", e.target.value)}
              options={[
                { value: "all", label: "All departments" },
                ...DEMO_DEPARTMENTS.map((d) => ({
                  value: d.id,
                  label: d.name,
                })),
              ]}
            />

            <Select
              label="Status"
              value={filters.status}
              onChange={(e) => setFilter("status", e.target.value)}
              options={[
                { value: "all", label: "All statuses" },
                { value: "pending", label: "Pending" },
                { value: "admitted", label: "Admitted" },
                { value: "discharged", label: "Discharged" },
              ]}
            />

            <Select
              label="Sort by"
              value={filters.sort}
              onChange={(e) => setFilter("sort", e.target.value)}
              options={[
                { value: "priority", label: "Priority then wait" },
                { value: "wait", label: "Longest wait first" },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3">
            <p
              aria-live="polite"
              className="tabular-data text-sm font-medium text-ink-secondary"
            >
              Showing {filteredPatients.length} of {patientsQuery.data.length}{" "}
              patients
            </p>

            {visibleChips.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                {visibleChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() =>
                      clearFilter(
                        chip.key as keyof typeof PATIENT_FILTER_DEFAULTS,
                      )
                    }
                    className="inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-full border border-border-default bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-primary hover:bg-brand-tint cursor-pointer"
                  >
                    <span>
                      {chip.label}: {chip.value}
                    </span>
                    <X aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                ))}
                <Button variant="ghost" size="sm" onClick={resetFilters}>
                  Clear all
                </Button>
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {patientsQuery.isLoading ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-16 w-full" />
          ))}
        </div>
      ) : patientsQuery.error ? (
        <ErrorState
          description={patientsQuery.error.message}
          onRetry={() => void patientsQuery.refetch()}
        />
      ) : filteredPatients.length === 0 ? (
        <EmptyState
          action={
            <Button variant="secondary" onClick={resetFilters}>
              Reset filters
            </Button>
          }
        />
      ) : (
        <>
          {/* Mobile card list */}
          <ul className="flex flex-col gap-3 md:hidden">
            {filteredPatients.map((patient) => (
              <li key={patient.id}>
                <button
                  type="button"
                  onClick={() => setSelectedPatient(patient)}
                  className="flex w-full flex-col gap-2.5 rounded-2xl border border-border-subtle bg-surface-card p-4 text-left shadow-soft"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="tabular-data font-mono text-base font-bold text-ink-primary">
                      {patient.id}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <PriorityBadge priority={patient.priority} />
                      <PatientStatusBadge status={patient.status} />
                    </div>
                  </div>
                  <p className="text-sm text-ink-secondary">
                    Dept: {patient.preferredDepartmentId.toUpperCase()} · Wait{" "}
                    {formatWaitDuration(patient.waitingSince, referenceMs)}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {patient.isolation !== "none" ? (
                      <Badge variant="warning">
                        {patient.isolation} isolation
                      </Badge>
                    ) : null}
                    {patient.requiredCare.map((c) => (
                      <Badge key={c} variant="low">
                        {c.replace("_", " ")}
                      </Badge>
                    ))}
                  </div>
                </button>
              </li>
            ))}
          </ul>

          {/* Desktop table */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-subtle/60 text-ink-muted">
                    <th scope="col" className="px-4 py-3 font-semibold">Patient ID</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Priority</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Department</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Care needed</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Isolation</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Waiting</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 font-semibold text-right">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPatients.map((patient) => (
                    <tr
                      key={patient.id}
                      className="border-b border-border-subtle/70 hover:bg-surface-subtle/40 last:border-b-0"
                    >
                      <td className="tabular-data px-4 py-3 font-mono font-semibold text-ink-primary">
                        {patient.id}
                      </td>
                      <td className="px-4 py-3">
                        <PriorityBadge priority={patient.priority} />
                      </td>
                      <td className="px-4 py-3 text-ink-primary">
                        {patient.preferredDepartmentId.toUpperCase()}
                      </td>
                      <td className="px-4 py-3 text-ink-muted">
                        {patient.requiredCare.length > 0
                          ? patient.requiredCare
                              .map((c) => c.replace("_", " "))
                              .join(", ")
                          : "Standard"}
                      </td>
                      <td className="px-4 py-3 text-ink-primary">
                        {patient.isolation}
                      </td>
                      <td className="tabular-data px-4 py-3 text-ink-muted">
                        {formatWaitDuration(patient.waitingSince, referenceMs)}
                      </td>
                      <td className="px-4 py-3">
                        <PatientStatusBadge status={patient.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedPatient(patient)}
                        >
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      <PatientDetailDrawer
        patient={selectedPatient}
        referenceMs={referenceMs}
        open={Boolean(selectedPatient)}
        onOpenChange={(open) => {
          if (!open) setSelectedPatient(null);
        }}
      />
    </div>
  );
}
