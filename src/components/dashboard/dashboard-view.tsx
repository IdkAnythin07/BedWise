"use client";

import { useEffect, useMemo, useState } from "react";
import { Radio } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Skeleton,
  Spinner,
} from "@/components/ui";
import {
  getDataSourceMode,
  useActivity,
  useBeds,
  useDemoTicker,
  usePatients,
} from "@/lib/data";
import { cn } from "@/lib/utils";
import { DepartmentOccupancy } from "./department-occupancy";
import { deriveOperationalAlerts } from "./derive-alerts";
import { KpiGrid } from "./kpi-grid";
import { PendingAdmissions } from "./pending-admissions";
import { PriorityAlerts } from "./priority-alerts";
import { RecentActivity } from "./recent-activity";
import { formatWaitDuration } from "./time-format";

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="flex items-center gap-3 rounded-2xl border border-border-subtle bg-surface-card px-5 py-3.5 shadow-soft">
        <Spinner showLabel />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <Card key={idx}>
            <CardContent className="flex flex-col gap-3 p-5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-28" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="flex flex-col gap-3 p-6">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-3 p-6">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function DashboardView() {
  const [liveUpdates, setLiveUpdates] = useState(true);
  const [referenceMs, setReferenceMs] = useState<number>(() =>
    Date.parse("2026-11-28T14:00:00.000Z"),
  );

  useDemoTicker(liveUpdates, 15_000);

  const bedsQuery = useBeds();
  const patientsQuery = usePatients();
  const activityQuery = useActivity();

  const isLoading =
    bedsQuery.isLoading || patientsQuery.isLoading || activityQuery.isLoading;
  const error = bedsQuery.error ?? patientsQuery.error ?? activityQuery.error;

  useEffect(() => {
    const id = requestAnimationFrame(() => setReferenceMs(Date.now()));
    return () => cancelAnimationFrame(id);
  }, [bedsQuery.data, patientsQuery.data, activityQuery.data]);

  const metrics = useMemo(() => {
    const beds = bedsQuery.data;
    const patients = patientsQuery.data;

    const outOfServiceCount = beds.filter(
      (b) => b.status === "out_of_service",
    ).length;
    const operationalBeds = beds.filter((b) => b.status !== "out_of_service");
    const availableCount = operationalBeds.filter(
      (b) => b.status === "available",
    ).length;
    const occupiedCount = operationalBeds.filter(
      (b) => b.status === "occupied",
    ).length;
    const cleaningReservedCount = operationalBeds.filter(
      (b) => b.status === "cleaning" || b.status === "reserved",
    ).length;

    const occupancyPct =
      operationalBeds.length > 0
        ? Math.round((occupiedCount / operationalBeds.length) * 100)
        : 0;

    const pendingPatients = patients.filter((p) => p.status === "pending");
    let longestWaitLabel = "0m";
    if (pendingPatients.length > 0) {
      const oldest = pendingPatients.reduce((min, p) =>
        Date.parse(p.waitingSince) < Date.parse(min.waitingSince) ? p : min,
      );
      longestWaitLabel = formatWaitDuration(oldest.waitingSince, referenceMs);
    }

    return {
      totalCapacity: operationalBeds.length,
      outOfServiceCount,
      availableCount,
      occupiedCount,
      cleaningReservedCount,
      pendingCount: pendingPatients.length,
      longestWaitLabel,
      occupancyPct,
    };
  }, [bedsQuery.data, patientsQuery.data, referenceMs]);

  const derivedAlerts = useMemo(
    () => deriveOperationalAlerts(bedsQuery.data, patientsQuery.data, referenceMs),
    [bedsQuery.data, patientsQuery.data, referenceMs],
  );

  const lastUpdatedLabel = useMemo(() => {
    return new Date(referenceMs).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }, [referenceMs]);

  function handleRetryAll() {
    void bedsQuery.refetch();
    void patientsQuery.refetch();
    void activityQuery.refetch();
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
              Capacity Dashboard
            </h1>
            <Badge variant="info">Sample data</Badge>
          </div>
          <p className="mt-1 text-base text-ink-muted">
            Real-time decision support overview across hospital departments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-card px-3.5 py-2 text-sm text-ink-secondary shadow-soft">
            <span
              aria-hidden="true"
              className={cn(
                "h-2.5 w-2.5 rounded-full",
                liveUpdates ? "bg-available-icon" : "bg-ink-subtle",
              )}
            />
            <span>
              Last updated{" "}
              <time
                dateTime={new Date(referenceMs).toISOString()}
                className="tabular-data font-semibold text-ink-primary"
              >
                {lastUpdatedLabel}
              </time>
            </span>
          </div>

          {getDataSourceMode() === "demo" ? (
            <Button
              variant="outline"
              size="sm"
              aria-pressed={liveUpdates}
              onClick={() => setLiveUpdates((prev) => !prev)}
            >
              <Radio aria-hidden="true" className="h-4 w-4 text-brand-accent" />
              <span>{liveUpdates ? "Live ticker: On" : "Live ticker: Paused"}</span>
            </Button>
          ) : null}
        </div>
      </header>

      {isLoading ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorState
          title="Unable to load capacity overview."
          description={error.message}
          onRetry={handleRetryAll}
        />
      ) : bedsQuery.isEmpty && patientsQuery.isEmpty ? (
        <EmptyState />
      ) : (
        <>
          <KpiGrid {...metrics} />

          <PriorityAlerts alerts={derivedAlerts} />

          <div className="grid gap-6 lg:grid-cols-2">
            <DepartmentOccupancy beds={bedsQuery.data} />
            <PendingAdmissions
              patients={patientsQuery.data}
              referenceMs={referenceMs}
            />
          </div>

          <RecentActivity
            events={activityQuery.data}
            referenceMs={referenceMs}
          />
        </>
      )}
    </div>
  );
}
