"use client";

import { useMemo, useState } from "react";
import { BarChart3, Table2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ProgressBar,
  type ProgressTone,
  type StatusBadgeVariant,
} from "@/components/ui";
import type { Bed } from "@/types";

interface DepartmentStats {
  id: string;
  name: string;
  total: number;
  occupied: number;
  available: number;
  cleaning: number;
  reserved: number;
  occupancyPct: number;
  statusVariant: StatusBadgeVariant;
  statusLabel: string;
  barTone: ProgressTone;
}

function getDepartmentStatus(pct: number): {
  statusVariant: StatusBadgeVariant;
  statusLabel: string;
  barTone: ProgressTone;
} {
  if (pct >= 90) {
    return { statusVariant: "critical", statusLabel: "Critical", barTone: "critical" };
  }
  if (pct >= 75) {
    return { statusVariant: "warning", statusLabel: "High load", barTone: "warning" };
  }
  return { statusVariant: "available", statusLabel: "Balanced", barTone: "brand" };
}

export function DepartmentOccupancy({ beds }: { beds: Bed[] }) {
  const [viewAsTable, setViewAsTable] = useState(false);

  const departments = useMemo<DepartmentStats[]>(() => {
    const map = new Map<
      string,
      { name: string; total: number; occupied: number; available: number; cleaning: number; reserved: number }
    >();

    for (const bed of beds) {
      if (bed.status === "out_of_service") continue;
      const entry = map.get(bed.departmentId) ?? {
        name: bed.departmentName,
        total: 0,
        occupied: 0,
        available: 0,
        cleaning: 0,
        reserved: 0,
      };
      entry.total += 1;
      if (bed.status === "occupied") entry.occupied += 1;
      if (bed.status === "available") entry.available += 1;
      if (bed.status === "cleaning") entry.cleaning += 1;
      if (bed.status === "reserved") entry.reserved += 1;
      map.set(bed.departmentId, entry);
    }

    return Array.from(map.entries())
      .map(([id, stats]) => {
        const occupancyPct =
          stats.total > 0 ? Math.round((stats.occupied / stats.total) * 100) : 0;
        const status = getDepartmentStatus(occupancyPct);
        return {
          id,
          ...stats,
          occupancyPct,
          ...status,
        };
      })
      .sort((a, b) => b.occupancyPct - a.occupancyPct);
  }, [beds]);

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>Occupancy by department</CardTitle>
          <CardDescription>
            Operational beds currently occupied across each unit.
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setViewAsTable((prev) => !prev)}
          aria-pressed={viewAsTable}
        >
          {viewAsTable ? (
            <>
              <BarChart3 aria-hidden="true" className="h-4 w-4" />
              <span>View as bars</span>
            </>
          ) : (
            <>
              <Table2 aria-hidden="true" className="h-4 w-4" />
              <span>View as table</span>
            </>
          )}
        </Button>
      </CardHeader>

      <CardContent>
        {departments.length === 0 ? (
          <EmptyState />
        ) : viewAsTable ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-ink-muted">
                  <th scope="col" className="py-2.5 pr-2 font-semibold">Department</th>
                  <th scope="col" className="px-2 py-2.5 font-semibold whitespace-nowrap">Occupied</th>
                  <th scope="col" className="px-2 py-2.5 font-semibold whitespace-nowrap">Available</th>
                  <th scope="col" className="hidden sm:table-cell px-2 py-2.5 font-semibold whitespace-nowrap">Cleaning</th>
                  <th scope="col" className="px-2 py-2.5 font-semibold whitespace-nowrap">Occ.</th>
                  <th scope="col" className="py-2.5 pl-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((dept) => (
                  <tr
                    key={dept.id}
                    className="border-b border-border-subtle/70 last:border-b-0"
                  >
                    <td className="py-3 pr-2 font-medium text-ink-primary">
                      {dept.name}
                    </td>
                    <td className="tabular-data px-2 py-3 text-ink-primary whitespace-nowrap">
                      {dept.occupied}/{dept.total}
                    </td>
                    <td className="tabular-data px-2 py-3 text-ink-primary whitespace-nowrap">
                      {dept.available}
                    </td>
                    <td className="tabular-data hidden sm:table-cell px-2 py-3 text-ink-muted whitespace-nowrap">
                      {dept.cleaning}
                    </td>
                    <td className="tabular-data px-2 py-3 font-semibold text-ink-primary whitespace-nowrap">
                      {dept.occupancyPct}%
                    </td>
                    <td className="py-3 pl-2">
                      <Badge
                        variant={dept.statusVariant}
                        className="min-w-28 justify-center whitespace-nowrap"
                      >
                        {dept.statusLabel}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <ul className="flex flex-col gap-4">
            {departments.map((dept) => (
              <li
                key={dept.id}
                className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-surface-subtle/50 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-ink-primary">
                    {dept.name}
                  </span>
                  <div className="flex items-center gap-2.5">
                    <span className="tabular-data text-sm text-ink-muted">
                      {dept.occupied}/{dept.total} occupied · {dept.available}{" "}
                      free
                    </span>
                    <Badge variant={dept.statusVariant}>
                      {dept.statusLabel}
                    </Badge>
                  </div>
                </div>
                <ProgressBar
                  value={dept.occupancyPct}
                  label={`${dept.name} occupancy`}
                  tone={dept.barTone}
                />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
