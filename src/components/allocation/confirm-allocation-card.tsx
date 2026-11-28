"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Input,
  SubmitButton,
} from "@/components/ui";
import type { Bed, Patient, Recommendation } from "@/types";

export interface ConfirmAllocationCardProps {
  patient: Patient;
  bed: Bed;
  recommendation: Recommendation;
  isNonTopBed: boolean;
  submitting: boolean;
  onConfirm: (overrideReason?: string) => Promise<void>;
}

export function ConfirmAllocationCard({
  patient,
  bed,
  recommendation,
  isNonTopBed,
  submitting,
  onConfirm,
}: ConfirmAllocationCardProps) {
  const [isolationChecked, setIsolationChecked] = useState(false);
  const [equipmentChecked, setEquipmentChecked] = useState(false);
  const [teamNotified, setTeamNotified] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");
  const [overrideError, setOverrideError] = useState<string | undefined>(
    undefined,
  );

  const checklistComplete =
    isolationChecked && equipmentChecked && teamNotified;
  const canSubmit =
    checklistComplete && (!isNonTopBed || overrideReason.trim().length >= 5);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!checklistComplete) return;
    if (isNonTopBed && overrideReason.trim().length < 5) {
      setOverrideError(
        "Please record a brief reason for choosing a non-top recommendation.",
      );
      return;
    }

    setOverrideError(undefined);
    await onConfirm(isNonTopBed ? overrideReason.trim() : undefined);
  }

  return (
    <Card className="border-brand-accent/40">
      <CardHeader>
        <CardTitle>3. Verify and confirm</CardTitle>
        <CardDescription>
          Complete all safety checks before confirming this assignment.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <Checkbox
              label="Isolation requirements checked"
              description={`Verified ${patient.isolation} isolation compatibility on ${bed.code}.`}
              checked={isolationChecked}
              onChange={(e) => setIsolationChecked(e.target.checked)}
            />
            <Checkbox
              label="Equipment confirmed"
              description={`Confirmed required equipment (${patient.requiredCare.length > 0 ? patient.requiredCare.join(", ").replaceAll("_", " ") : "standard care"}) is ready.`}
              checked={equipmentChecked}
              onChange={(e) => setEquipmentChecked(e.target.checked)}
            />
            <Checkbox
              label="Receiving team notified"
              description={`${bed.departmentName} charge nurse has been alerted.`}
              checked={teamNotified}
              onChange={(e) => setTeamNotified(e.target.checked)}
            />
          </div>

          {isNonTopBed ? (
            <Input
              label="Reason for choosing non-top bed (required)"
              placeholder="e.g. Closer to nursing station per charge nurse request"
              value={overrideReason}
              onChange={(e) => {
                setOverrideReason(e.target.value);
                if (overrideError) setOverrideError(undefined);
              }}
              error={overrideError}
            />
          ) : null}

          <div className="rounded-2xl border border-border-subtle bg-brand-tint/45 p-4">
            <p className="text-sm font-semibold text-ink-primary">
              Assign {patient.id} to Bed {bed.code} ({bed.departmentName})
            </p>
            <p className="mt-1 text-xs text-ink-secondary">
              Match score {recommendation.score}/100 ({recommendation.confidence}
              ). Bed status will update to occupied and the patient will be
              marked admitted.
            </p>
          </div>

          <SubmitButton
            disabled={!canSubmit}
            loading={submitting}
            loadingLabel="Confirming assignment..."
            className="w-full"
          />
        </form>
      </CardContent>
    </Card>
  );
}
