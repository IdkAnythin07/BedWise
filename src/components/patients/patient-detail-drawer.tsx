"use client";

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
} from "@/components/ui";
import { formatWaitDuration } from "@/components/dashboard";
import type { Patient } from "@/types";
import { PatientStatusBadge, PriorityBadge } from "./patient-badges";

export interface PatientDetailDrawerProps {
  patient: Patient | null;
  referenceMs: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PatientDetailDrawer({
  patient,
  referenceMs,
  open,
  onOpenChange,
}: PatientDetailDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right">
        {patient ? (
          <>
            <SheetHeader>
              <div className="flex flex-wrap items-center gap-2.5">
                <SheetTitle className="tabular-data font-mono">
                  {patient.id}
                </SheetTitle>
                <PriorityBadge priority={patient.priority} />
                <PatientStatusBadge status={patient.status} />
              </div>
              <SheetDescription>
                Age group {patient.ageGroup} · Preferred:{" "}
                {patient.preferredDepartmentId.toUpperCase()} · Waiting{" "}
                {formatWaitDuration(patient.waitingSince, referenceMs)}
              </SheetDescription>
            </SheetHeader>

            <div className="mt-6 flex flex-col gap-5">
              <section className="rounded-2xl border border-border-subtle bg-surface-subtle/60 p-4">
                <h3 className="text-sm font-semibold text-ink-secondary">
                  Clinical summary
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-primary">
                  {patient.clinicalSummary}
                </p>
              </section>

              <section>
                <h3 className="text-sm font-semibold text-ink-secondary">
                  Isolation need
                </h3>
                <div className="mt-2">
                  <Badge
                    variant={patient.isolation === "none" ? "low" : "warning"}
                  >
                    {patient.isolation === "none"
                      ? "No isolation required"
                      : `${patient.isolation} isolation`}
                  </Badge>
                </div>
              </section>

              <section>
                <h3 className="text-sm font-semibold text-ink-secondary">
                  Required care capabilities
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {patient.requiredCare.length === 0 ? (
                    <span className="text-sm text-ink-muted">
                      Standard ward care
                    </span>
                  ) : (
                    patient.requiredCare.map((req) => (
                      <Badge key={req} variant="info">
                        {req.replace("_", " ")}
                      </Badge>
                    ))
                  )}
                </div>
              </section>
            </div>

            <SheetFooter>
              <SheetClose asChild>
                <Button variant="outline">Close</Button>
              </SheetClose>
              <Link
                href={`/allocate?patient=${encodeURIComponent(patient.id)}`}
                className="inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-sm font-medium text-ink-on-primary shadow-soft hover:bg-brand-primary-hover"
              >
                <span>Find a bed</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
