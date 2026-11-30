"use client";

import { useEffect, useMemo, useState } from "react";
import { LayoutGrid, Table2, X } from "lucide-react";
import { formatRelativeTime } from "@/components/dashboard";
import { STATUS_ETA_MINUTES } from "@/lib/allocation/config";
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
import { DEMO_DEPARTMENTS } from "@/data/demo";
import { useBeds } from "@/lib/data";
import { motionClasses } from "@/lib/motion";
import { useFilters } from "@/lib/utils";
import type { Bed } from "@/types";
import { BedDetailDrawer } from "./bed-detail-drawer";
import { BedStatusBadge } from "./bed-status-badge";

const BED_FILTER_DEFAULTS = {
  q: "",
  department: "all",
  status: "all",
  feature: "all",
  view: "table",
};

const BED_FILTER_LABELS = {
  q: "Search",
  department: "Department",
  status: "Status",
  feature: "Feature",
  view: "View",
};

export function BedsView() {
  const bedsQuery = useBeds();
  const {
    filters,
    setFilter,
    clearFilter,
    resetFilters,
    activeChips,
  } = useFilters({
    defaults: BED_FILTER_DEFAULTS,
    labels: BED_FILTER_LABELS,
  });

  const [selectedBed, setSelectedBed] = useState<Bed | null>(null);
  const [referenceMs, setReferenceMs] = useState<number>(() =>
    Date.parse("2026-11-30T14:00:00.000Z"),
  );

  useEffect(() => {
    const id = requestAnimationFrame(() => setReferenceMs(Date.now()));
    return () => cancelAnimationFrame(id);
  }, [bedsQuery.data]);

  const visibleChips = activeChips.filter((chip) => chip.key !== "view");

  const filteredBeds = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return bedsQuery.data.filter((bed) => {
      if (filters.department !== "all" && bed.departmentId !== filters.department) {
        return false;
      }
      if (filters.status !== "all" && bed.status !== filters.status) {
        return false;
      }
      if (filters.feature !== "all") {
        if (filters.feature === "isolation") {
          if (!bed.supportsIsolation.includes("airborne")) return false;
        } else if (
          !bed.features.includes(filters.feature as Bed["features"][number])
        ) {
          return false;
        }
      }
      if (q) {
        const haystack = `${bed.code} ${bed.departmentName} ${bed.room} ${bed.assignedPatientId ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [bedsQuery.data, filters]);

  const bedsByWard = useMemo(() => {
    const groups = new Map<string, { name: string; beds: Bed[] }>();
    for (const bed of filteredBeds) {
      const existing = groups.get(bed.departmentId) ?? {
        name: bed.departmentName,
        beds: [],
      };
      existing.beds.push(bed);
      groups.set(bed.departmentId, existing);
    }
    return Array.from(groups.entries());
  }, [filteredBeds]);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
            Beds Inventory
          </h1>
          <p className="mt-1 text-base text-ink-muted">
            Inspect bed availability, equipment, and isolation readiness across wards.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-border-default bg-surface-card p-1 shadow-soft">
          <Button
            variant={filters.view === "table" ? "primary" : "ghost"}
            size="sm"
            onClick={() => setFilter("view", "table")}
            aria-pressed={filters.view === "table"}
          >
            <Table2 aria-hidden="true" className="h-4 w-4" />
            <span>Table</span>
          </Button>
          <Button
            variant={filters.view === "grid" ? "primary" : "ghost"}
            size="sm"
            onClick={() => setFilter("view", "grid")}
            aria-pressed={filters.view === "grid"}
          >
            <LayoutGrid aria-hidden="true" className="h-4 w-4" />
            <span>Ward grid</span>
          </Button>
        </div>
      </header>

      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <SearchInput
              label="Search beds"
              value={filters.q}
              onChange={(e) => setFilter("q", e.target.value)}
              onClear={() => clearFilter("q")}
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
                { value: "available", label: "Available" },
                { value: "occupied", label: "Occupied" },
                { value: "cleaning", label: "Cleaning" },
                { value: "reserved", label: "Reserved" },
                { value: "out_of_service", label: "Out of service" },
              ]}
            />

            <Select
              label="Features"
              value={filters.feature}
              onChange={(e) => setFilter("feature", e.target.value)}
              options={[
                { value: "all", label: "All features" },
                { value: "isolation", label: "Airborne isolation" },
                { value: "ventilator", label: "Ventilator" },
                { value: "monitor", label: "Monitor" },
                { value: "bariatric", label: "Bariatric" },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3">
            <p
              aria-live="polite"
              className="tabular-data text-sm font-medium text-ink-secondary"
            >
              Showing {filteredBeds.length} of {bedsQuery.data.length} beds
            </p>

            {visibleChips.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                {visibleChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() =>
                      clearFilter(chip.key as keyof typeof BED_FILTER_DEFAULTS)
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

      {bedsQuery.isLoading ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-16 w-full" />
          ))}
        </div>
      ) : bedsQuery.error ? (
        <ErrorState
          description={bedsQuery.error.message}
          onRetry={() => void bedsQuery.refetch()}
        />
      ) : filteredBeds.length === 0 ? (
        <EmptyState
          action={
            <Button variant="secondary" onClick={resetFilters}>
              Reset filters
            </Button>
          }
        />
      ) : filters.view === "grid" ? (
        <div className="flex flex-col gap-6">
          {bedsByWard.map(([deptId, group]) => (
            <section key={deptId} className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-ink-primary">
                  {group.name}
                </h2>
                <span className="tabular-data text-sm text-ink-muted">
                  {group.beds.length} beds
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {group.beds.map((bed) => (
                  <button
                    key={bed.id}
                    type="button"
                    onClick={() => setSelectedBed(bed)}
                    className={`flex min-h-24 flex-col items-start justify-between gap-2 rounded-2xl border border-border-subtle bg-surface-card p-4 text-left shadow-soft hover:border-brand-accent cursor-pointer ${motionClasses.cardHover}`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="tabular-data font-mono text-base font-bold text-ink-primary">
                        {bed.code}
                      </span>
                      <span className="text-xs text-ink-muted">
                        Rm {bed.room}
                      </span>
                    </div>
                    <div className="flex w-full items-center justify-between gap-2">
                      <BedStatusBadge status={bed.status} />
                      <span className="tabular-data text-xs text-ink-muted">
                        {bed.status === "cleaning" || bed.status === "reserved"
                          ? `~${STATUS_ETA_MINUTES[bed.status]}m ETA`
                          : formatRelativeTime(bed.updatedAt, referenceMs)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <>
          {/* Mobile card list */}
          <ul className="flex flex-col gap-3 md:hidden">
            {filteredBeds.map((bed) => (
              <li key={bed.id}>
                <button
                  type="button"
                  onClick={() => setSelectedBed(bed)}
                  className="flex w-full flex-col gap-2.5 rounded-2xl border border-border-subtle bg-surface-card p-4 text-left shadow-soft"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="tabular-data font-mono text-base font-bold text-ink-primary">
                      {bed.code}
                    </span>
                    <BedStatusBadge status={bed.status} />
                  </div>
                  <p className="text-sm text-ink-secondary">
                    {bed.departmentName} · Room {bed.room} ·{" "}
                    <span className="tabular-data text-ink-muted">
                      {bed.status === "cleaning" || bed.status === "reserved"
                        ? `~${STATUS_ETA_MINUTES[bed.status]}m ETA`
                        : `Updated ${formatRelativeTime(bed.updatedAt, referenceMs)}`}
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {bed.features.map((f) => (
                      <Badge key={f} variant="low">
                        {f.replace("_", " ")}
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
                    <th scope="col" className="px-4 py-3 font-semibold">Bed</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Department</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Room</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Updated / ETA</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Features</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Occupant</th>
                    <th scope="col" className="px-4 py-3 font-semibold text-right">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBeds.map((bed) => (
                    <tr
                      key={bed.id}
                      className="border-b border-border-subtle/70 hover:bg-surface-subtle/40 last:border-b-0"
                    >
                      <td className="tabular-data px-4 py-3 font-mono font-semibold text-ink-primary">
                        {bed.code}
                      </td>
                      <td className="px-4 py-3 text-ink-primary">
                        {bed.departmentName}
                      </td>
                      <td className="tabular-data px-4 py-3 text-ink-muted">
                        {bed.room}
                      </td>
                      <td className="px-4 py-3">
                        <BedStatusBadge status={bed.status} />
                      </td>
                      <td className="tabular-data px-4 py-3 text-ink-muted whitespace-nowrap">
                        {bed.status === "cleaning" || bed.status === "reserved"
                          ? `~${STATUS_ETA_MINUTES[bed.status]}m ETA`
                          : formatRelativeTime(bed.updatedAt, referenceMs)}
                      </td>
                      <td className="px-4 py-3 text-ink-muted">
                        {bed.features
                          .map((f) => f.replace("_", " "))
                          .join(", ")}
                      </td>
                      <td className="tabular-data px-4 py-3 font-mono text-ink-secondary">
                        {bed.assignedPatientId ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedBed(bed)}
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

      <BedDetailDrawer
        bed={selectedBed}
        open={Boolean(selectedBed)}
        onOpenChange={(open) => {
          if (!open) setSelectedBed(null);
        }}
      />
    </div>
  );
}
