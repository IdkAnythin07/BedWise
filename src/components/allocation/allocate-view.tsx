"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Skeleton,
  toast,
} from "@/components/ui";
import { formatWaitDuration } from "@/components/dashboard";
import { PriorityBadge } from "@/components/patients";
import { recommendBeds, sortPatientQueue } from "@/lib/allocation";
import { dataProvider, useBeds, usePatients } from "@/lib/data";
import { ConfirmAllocationCard } from "./confirm-allocation-card";
import { NoMatchPanel } from "./no-match-panel";
import { PatientQueuePicker } from "./patient-queue-picker";
import { RecommendationList } from "./recommendation-list";
import { WhyThisBedPanel } from "./why-this-bed-panel";

export function AllocateView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryPatientId = searchParams.get("patient");

  const bedsQuery = useBeds();
  const patientsQuery = usePatients();

  const [manualPatientId, setManualPatientId] = useState<string | null>(null);
  const [selectedBedId, setSelectedBedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [allocationError, setAllocationError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [referenceMs, setReferenceMs] = useState<number>(() =>
    Date.parse("2026-11-28T14:00:00.000Z"),
  );

  useEffect(() => {
    const id = requestAnimationFrame(() => setReferenceMs(Date.now()));
    return () => cancelAnimationFrame(id);
  }, [bedsQuery.data, patientsQuery.data]);

  const pendingPatients = useMemo(
    () =>
      sortPatientQueue(
        patientsQuery.data.filter((p) => p.status === "pending"),
      ),
    [patientsQuery.data],
  );

  const selectedPatient = useMemo(() => {
    const preferredId = manualPatientId ?? queryPatientId;
    if (preferredId) {
      const found = pendingPatients.find((p) => p.id === preferredId);
      if (found) return found;
    }
    return pendingPatients[0] ?? null;
  }, [manualPatientId, pendingPatients, queryPatientId]);

  const bedsById = useMemo(
    () => new Map(bedsQuery.data.map((b) => [b.id, b])),
    [bedsQuery.data],
  );

  const recommendationResult = useMemo(() => {
    if (!selectedPatient) return null;
    return recommendBeds(selectedPatient, bedsQuery.data, 10);
  }, [bedsQuery.data, selectedPatient]);

  const activeRecommendation = useMemo(() => {
    if (!recommendationResult || !recommendationResult.matched) return null;
    if (selectedBedId) {
      const found = recommendationResult.recommendations.find(
        (r) => r.bedId === selectedBedId,
      );
      if (found) return found;
    }
    return recommendationResult.recommendations[0] ?? null;
  }, [recommendationResult, selectedBedId]);

  const activeBed = activeRecommendation
    ? bedsById.get(activeRecommendation.bedId) ?? null
    : null;

  const isNonTopBed = Boolean(
    recommendationResult?.matched &&
      activeRecommendation &&
      recommendationResult.recommendations[0]?.bedId !==
        activeRecommendation.bedId,
  );

  function handleSelectPatient(patientId: string) {
    setManualPatientId(patientId);
    setSelectedBedId(null);
    setAllocationError(null);
    router.replace(`/allocate?patient=${encodeURIComponent(patientId)}`, {
      scroll: false,
    });
    setAnnouncement(`Selected patient ${patientId} for bed matching.`);
  }

  function handleSelectBed(bedId: string) {
    setSelectedBedId(bedId);
    setAllocationError(null);
    const bed = bedsById.get(bedId);
    if (bed) {
      setAnnouncement(`Selected candidate bed ${bed.code}.`);
    }
  }

  async function handleConfirm(overrideReason?: string) {
    if (!selectedPatient || !activeBed || !activeRecommendation) return;

    setSubmitting(true);
    setAllocationError(null);

    try {
      await dataProvider.allocate({
        patientId: selectedPatient.id,
        bedId: activeBed.id,
        confirmedBy: "Charge Nurse",
        notes: overrideReason
          ? `Non-top bed reason: ${overrideReason}`
          : undefined,
        recommendationScore: activeRecommendation.score,
      });

      const assignedBedId = activeBed.id;
      const assignedBedCode = activeBed.code;
      const assignedPatientId = selectedPatient.id;

      setAnnouncement(
        `Confirmed assignment of ${assignedPatientId} to ${assignedBedCode}.`,
      );
      setSelectedBedId(null);
      setManualPatientId(null);

      toast.success("You're in tip-top condition!", {
        description: `Assigned ${assignedPatientId} to Bed ${assignedBedCode}.`,
        duration: 10_000,
        action: {
          label: "Undo",
          onClick: () => {
            void dataProvider.release({
              bedId: assignedBedId,
              nextStatus: "available",
              actor: "Charge Nurse (Undo)",
            });
            toast.info(`Released Bed ${assignedBedCode}.`);
          },
        },
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "This bed was just assigned or became unavailable.";
      setAllocationError(
        `${message} Recommendations have been refreshed—please choose another bed.`,
      );
      setSelectedBedId(null);
      await bedsQuery.refetch();
      await patientsQuery.refetch();
    } finally {
      setSubmitting(false);
    }
  }

  const isLoading = bedsQuery.isLoading || patientsQuery.isLoading;
  const loadError = bedsQuery.error ?? patientsQuery.error;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
            Allocate Bed
          </h1>
          <p className="mt-1 text-base text-ink-muted">
            Review ranked recommendations, inspect every scoring factor, and
            confirm placement.
          </p>
        </div>

        <Badge variant="info" icon={ShieldCheck} className="self-start">
          Decision support only. Staff verify and decide.
        </Badge>
      </header>

      <div className="sr-only" aria-live="polite">
        {announcement}
      </div>

      {isLoading ? (
        <div className="grid gap-6 lg:grid-cols-12" aria-busy="true">
          <Skeleton className="h-96 lg:col-span-4" />
          <Skeleton className="h-96 lg:col-span-8" />
        </div>
      ) : loadError ? (
        <ErrorState
          description={loadError.message}
          onRetry={() => {
            void bedsQuery.refetch();
            void patientsQuery.refetch();
          }}
        />
      ) : pendingPatients.length === 0 ? (
        <EmptyState
          title="No symptoms of data found."
          description="Every patient in the queue has already been placed."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-4">
            <PatientQueuePicker
              patients={patientsQuery.data}
              selectedPatientId={selectedPatient?.id ?? null}
              onSelect={handleSelectPatient}
              referenceMs={referenceMs}
            />
          </div>

          <div className="flex flex-col gap-6 lg:col-span-8">
            {allocationError ? (
              <ErrorState
                title="Bed no longer available"
                description={allocationError}
                onRetry={() => {
                  setAllocationError(null);
                  void bedsQuery.refetch();
                }}
              />
            ) : null}

            {selectedPatient ? (
              <>
                <Card>
                  <CardContent className="flex flex-col gap-3 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="tabular-data font-mono text-xl font-bold text-ink-primary">
                          {selectedPatient.id}
                        </span>
                        <PriorityBadge priority={selectedPatient.priority} />
                        <Badge
                          variant={
                            selectedPatient.isolation === "none"
                              ? "low"
                              : "warning"
                          }
                        >
                          {selectedPatient.isolation === "none"
                            ? "No isolation"
                            : `${selectedPatient.isolation} isolation`}
                        </Badge>
                      </div>
                      <span className="tabular-data text-sm font-medium text-ink-muted">
                        Waiting{" "}
                        {formatWaitDuration(
                          selectedPatient.waitingSince,
                          referenceMs,
                        )}
                      </span>
                    </div>

                    <p className="text-sm text-ink-secondary">
                      Preferred department:{" "}
                      <strong className="text-ink-primary">
                        {selectedPatient.preferredDepartmentId.toUpperCase()}
                      </strong>{" "}
                      · Care needed:{" "}
                      {selectedPatient.requiredCare.length > 0
                        ? selectedPatient.requiredCare
                            .map((c) => c.replaceAll("_", " "))
                            .join(", ")
                        : "Standard ward care"}
                    </p>
                    <p className="text-sm text-ink-muted">
                      {selectedPatient.clinicalSummary}
                    </p>
                  </CardContent>
                </Card>

                {recommendationResult && !recommendationResult.matched ? (
                  <NoMatchPanel result={recommendationResult} />
                ) : recommendationResult && recommendationResult.matched ? (
                  <>
                    <RecommendationList
                      recommendations={recommendationResult.recommendations}
                      bedsById={bedsById}
                      selectedBedId={activeBed?.id ?? null}
                      onSelectBed={handleSelectBed}
                    />

                    {activeRecommendation && activeBed ? (
                      <div className="grid gap-6 xl:grid-cols-2">
                        <WhyThisBedPanel
                          patient={selectedPatient}
                          recommendation={activeRecommendation}
                          bed={activeBed}
                          allBeds={bedsQuery.data}
                        />
                        <ConfirmAllocationCard
                          key={`${selectedPatient.id}-${activeBed.id}`}
                          patient={selectedPatient}
                          bed={activeBed}
                          recommendation={activeRecommendation}
                          isNonTopBed={isNonTopBed}
                          submitting={submitting}
                          onConfirm={handleConfirm}
                        />
                      </div>
                    ) : null}
                  </>
                ) : null}
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
