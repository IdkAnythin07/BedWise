"use client";

import { useState } from "react";
import { Plus, Sparkles } from "lucide-react";
import {
  Badge,
  Button,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Select,
  SubmitButton,
  toast,
} from "@/components/ui";
import { DEMO_DEPARTMENTS } from "@/data/demo";
import { ALLOWED_AGE_GROUPS, type SanitizedParsedNote } from "@/lib/ai/schemas";
import { dataProvider } from "@/lib/data";
import type { CareRequirement, IsolationType, Priority } from "@/types";

const CARE_OPTIONS: Array<{ value: CareRequirement; label: string }> = [
  { value: "monitor", label: "Vital / cardiac monitor" },
  { value: "oxygen", label: "Wall oxygen" },
  { value: "ventilator", label: "Ventilator" },
  { value: "negative_pressure", label: "Negative-pressure room" },
  { value: "bariatric", label: "Bariatric-rated bed" },
];

export function NewAdmissionDialog() {
  const [open, setOpen] = useState(false);
  const [patientId, setPatientId] = useState("");
  const [ageGroup, setAgeGroup] = useState("50–59");
  const [priority, setPriority] = useState<Priority>("P2");
  const [departmentId, setDepartmentId] = useState("med");
  const [isolation, setIsolation] = useState<IsolationType>("none");
  const [requiredCare, setRequiredCare] = useState<CareRequirement[]>([
    "monitor",
  ]);
  const [clinicalSummary, setClinicalSummary] = useState("");
  const [fictionalNote, setFictionalNote] = useState("");
  const [parsingNote, setParsingNote] = useState(false);
  const [parseError, setParseError] = useState<string | undefined>(undefined);
  const [aiSuggested, setAiSuggested] = useState<SanitizedParsedNote | null>(
    null,
  );
  const [aiVerified, setAiVerified] = useState(false);
  const [errors, setErrors] = useState<{
    patientId?: string;
    clinicalSummary?: string;
    aiVerified?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);

  async function handleFillFromNote() {
    if (fictionalNote.trim().length < 10) {
      setParseError(
        "Enter at least 10 characters of a fictional admission note.",
      );
      return;
    }

    setParseError(undefined);
    setParsingNote(true);
    try {
      const response = await fetch("/api/ai/parse-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: fictionalNote.trim() }),
      });

      const data = (await response.json()) as {
        extracted?: SanitizedParsedNote;
        source?: "gemini" | "unavailable";
        error?: string;
      };

      if (!response.ok || !data.extracted) {
        throw new Error(data.error ?? "Could not extract fields from note.");
      }

      if (data.source === "unavailable") {
        setParseError(
          "AI extraction is disabled (GEMINI_ENABLED=false). Please fill the fields manually.",
        );
        return;
      }

      const ext = data.extracted;
      if (ext.ageGroup) setAgeGroup(ext.ageGroup);
      if (ext.departmentId) setDepartmentId(ext.departmentId);
      if (ext.isolation) setIsolation(ext.isolation);
      if (ext.requiredCare.length > 0) setRequiredCare(ext.requiredCare);
      if (!clinicalSummary.trim()) {
        setClinicalSummary(fictionalNote.trim().slice(0, 140));
      }
      setAiSuggested(ext);
      setAiVerified(false);
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : "Could not parse admission note.",
      );
    } finally {
      setParsingNote(false);
    }
  }

  function toggleCare(item: CareRequirement, checked: boolean) {
    setRequiredCare((prev) =>
      checked ? [...prev, item] : prev.filter((c) => c !== item),
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: typeof errors = {};
    const trimmedId = patientId.trim().toUpperCase();

    if (!/^DP-\d{4,}$/.test(trimmedId)) {
      nextErrors.patientId =
        "Use a pseudonymous ID in DP-XXXX format (e.g. DP-1042).";
    }
    if (clinicalSummary.trim().length < 8) {
      nextErrors.clinicalSummary =
        "Add a brief care note (at least 8 characters, no real names).";
    }
    if (aiSuggested && !aiVerified) {
      nextErrors.aiVerified =
        "Please verify the AI-suggested fields before submitting.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await dataProvider.addPatient({
        id: trimmedId,
        ageGroup,
        priority,
        preferredDepartmentId: departmentId,
        isolation,
        requiredCare,
        clinicalSummary,
      });
      toast.success("You're in tip-top condition!", {
        description: `Admission request ${trimmedId} added to the queue.`,
      });
      setPatientId("");
      setClinicalSummary("");
      setOpen(false);
    } catch (err) {
      setErrors({
        patientId:
          err instanceof Error ? err.message : "Could not add admission request.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="primary">
          <Plus aria-hidden="true" className="h-4 w-4" />
          <span>New admission request</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New admission request</DialogTitle>
          <DialogDescription>
            Enter pseudonymous intake details only. Never enter real patient
            names or identifiable information.
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-2.5 rounded-2xl border border-border-subtle bg-surface-subtle/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="fictional-admission-note"
                className="text-sm font-semibold text-ink-secondary"
              >
                Optional: Fill from fictional admission note
              </label>
              <span className="text-xs text-ink-muted">
                Demo accepts fictional notes only (max 2,000 chars)
              </span>
            </div>
            <textarea
              id="fictional-admission-note"
              rows={3}
              maxLength={2000}
              placeholder="e.g. Fictional 64yo requiring respiratory care, wall oxygen, and droplet isolation..."
              value={fictionalNote}
              onChange={(e) => {
                setFictionalNote(e.target.value);
                if (parseError) setParseError(undefined);
              }}
              className="w-full rounded-xl border border-border-default bg-surface-input p-3 text-sm text-ink-primary placeholder:text-ink-subtle focus:border-brand-accent"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                loading={parsingNote}
                loadingLabel="Extracting fields..."
                onClick={() => void handleFillFromNote()}
              >
                <Sparkles aria-hidden="true" className="h-4 w-4" />
                <span>Fill from note</span>
              </Button>
              {aiSuggested ? (
                <Badge variant="warning">
                  AI-generated. Verify against the factor table
                </Badge>
              ) : null}
            </div>
            {parseError ? (
              <p role="alert" className="text-xs font-medium text-critical-ink">
                {parseError}
              </p>
            ) : null}
            {aiSuggested ? (
              <div className="flex flex-col gap-1.5 rounded-xl border border-warning-border bg-warning-bg/50 p-3 text-xs text-ink-primary">
                <p className="font-semibold text-warning-ink">
                  AI-suggested, please verify:
                </p>
                {aiSuggested.ageGroupEvidence ? (
                  <p>
                    Age group ({aiSuggested.ageGroup}): &ldquo;
                    {aiSuggested.ageGroupEvidence}&rdquo;
                  </p>
                ) : null}
                {aiSuggested.departmentEvidence ? (
                  <p>
                    Department ({aiSuggested.departmentId?.toUpperCase()}): &ldquo;
                    {aiSuggested.departmentEvidence}&rdquo;
                  </p>
                ) : null}
                {aiSuggested.isolationEvidence ? (
                  <p>
                    Isolation ({aiSuggested.isolation}): &ldquo;
                    {aiSuggested.isolationEvidence}&rdquo;
                  </p>
                ) : null}
                {aiSuggested.careEvidence.map((item) => (
                  <p key={item.care}>
                    {item.care.replaceAll("_", " ")}: &ldquo;{item.quote}&rdquo;
                  </p>
                ))}
                <Checkbox
                  label="I have reviewed the AI-suggested fields"
                  checked={aiVerified}
                  onChange={(e) => {
                    setAiVerified(e.target.checked);
                    if (errors.aiVerified) {
                      setErrors((prev) => ({ ...prev, aiVerified: undefined }));
                    }
                  }}
                />
                {errors.aiVerified ? (
                  <p role="alert" className="font-medium text-critical-ink">
                    {errors.aiVerified}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Pseudonymous ID"
              placeholder="DP-1031"
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              error={errors.patientId}
            />
            <Select
              label="Age group"
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value)}
              options={ALLOWED_AGE_GROUPS.map((group) => ({
                value: group,
                label: group,
              }))}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              options={[
                { value: "P1", label: "P1 Critical" },
                { value: "P2", label: "P2 High" },
                { value: "P3", label: "P3 Standard" },
                { value: "P4", label: "P4 Routine" },
              ]}
            />
            <Select
              label="Isolation need"
              value={isolation}
              onChange={(e) => setIsolation(e.target.value as IsolationType)}
              options={[
                { value: "none", label: "None" },
                { value: "contact", label: "Contact" },
                { value: "droplet", label: "Droplet" },
                { value: "airborne", label: "Airborne" },
              ]}
            />
          </div>

          <Select
            label="Department needed"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            options={DEMO_DEPARTMENTS.map((d) => ({
              value: d.id,
              label: d.name,
            }))}
          />

          <fieldset className="rounded-xl border border-border-subtle p-3">
            <legend className="px-1 text-sm font-medium text-ink-secondary">
              Care requirements
            </legend>
            <div className="grid gap-1 sm:grid-cols-2">
              {CARE_OPTIONS.map((opt) => (
                <Checkbox
                  key={opt.value}
                  label={opt.label}
                  checked={requiredCare.includes(opt.value)}
                  onChange={(e) => toggleCare(opt.value, e.target.checked)}
                />
              ))}
            </div>
          </fieldset>

          <Input
            label="Clinical summary"
            placeholder="e.g. Post-operative observation with telemetry"
            value={clinicalSummary}
            onChange={(e) => setClinicalSummary(e.target.value)}
            error={errors.clinicalSummary}
          />

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <SubmitButton loading={submitting} />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
