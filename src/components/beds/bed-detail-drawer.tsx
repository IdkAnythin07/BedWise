"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  Badge,
  Button,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  toast,
} from "@/components/ui";
import { dataProvider } from "@/lib/data";
import type { Bed } from "@/types";
import { BedStatusBadge } from "./bed-status-badge";

export interface BedDetailDrawerProps {
  bed: Bed | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BedDetailDrawer({
  bed,
  open,
  onOpenChange,
}: BedDetailDrawerProps) {
  const [updating, setUpdating] = useState(false);

  async function handleRelease(nextStatus: "cleaning" | "available") {
    if (!bed) return;
    setUpdating(true);
    try {
      await dataProvider.release({
        bedId: bed.id,
        nextStatus,
        actor: "Bed Coordinator",
      });
      toast.success("You're in tip-top condition!", {
        description: `Bed ${bed.code} updated to ${nextStatus}.`,
      });
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update bed status.",
      );
    } finally {
      setUpdating(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right">
        {bed ? (
          <>
            <SheetHeader>
              <div className="flex flex-wrap items-center gap-2.5">
                <SheetTitle className="tabular-data font-mono">
                  {bed.code}
                </SheetTitle>
                <BedStatusBadge status={bed.status} />
              </div>
              <SheetDescription>
                {bed.departmentName} · Room {bed.room}
              </SheetDescription>
            </SheetHeader>

            <div className="mt-6 flex flex-col gap-5">
              <section className="rounded-2xl border border-border-subtle bg-surface-subtle/60 p-4">
                <h3 className="text-sm font-semibold text-ink-secondary">
                  Current occupant
                </h3>
                {bed.assignedPatientId ? (
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="tabular-data font-mono text-lg font-semibold text-ink-primary">
                      {bed.assignedPatientId}
                    </span>
                    <Link
                      href={`/patients?q=${encodeURIComponent(bed.assignedPatientId)}`}
                      className="text-sm font-medium text-brand-primary underline-offset-4 hover:underline"
                    >
                      View patient
                    </Link>
                  </div>
                ) : (
                  <p className="mt-1.5 text-sm text-ink-muted">
                    No patient currently assigned to this bed.
                  </p>
                )}
              </section>

              <section>
                <h3 className="text-sm font-semibold text-ink-secondary">
                  Bed equipment &amp; features
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {bed.features.map((feature) => (
                    <Badge key={feature} variant="info">
                      {feature.replace("_", " ")}
                    </Badge>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="text-sm font-semibold text-ink-secondary">
                  Supported isolation
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {bed.supportsIsolation.map((iso) => (
                    <Badge key={iso} variant="low">
                      {iso}
                    </Badge>
                  ))}
                </div>
              </section>
            </div>

            <SheetFooter>
              <SheetClose asChild>
                <Button variant="outline">Close</Button>
              </SheetClose>

              {bed.status === "occupied" ? (
                <Button
                  variant="secondary"
                  loading={updating}
                  onClick={() => void handleRelease("cleaning")}
                >
                  Release to cleaning
                </Button>
              ) : null}

              {bed.status === "cleaning" || bed.status === "reserved" ? (
                <Button
                  variant="primary"
                  loading={updating}
                  onClick={() => void handleRelease("available")}
                >
                  Mark available
                </Button>
              ) : null}

              {bed.status === "available" ? (
                <Link
                  href={`/allocate?bed=${encodeURIComponent(bed.id)}`}
                  className="inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-sm font-medium text-ink-on-primary shadow-soft hover:bg-brand-primary-hover"
                >
                  <span>Match a patient</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              ) : null}
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
