"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import {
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
  const [errors, setErrors] = useState<{
    patientId?: string;
    clinicalSummary?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);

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

      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New admission request</DialogTitle>
          <DialogDescription>
            Enter pseudonymous intake details only. Never enter real patient
            names or identifiable information.
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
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
              options={[
                { value: "20–29", label: "20–29" },
                { value: "30–39", label: "30–39" },
                { value: "40–49", label: "40–49" },
                { value: "50–59", label: "50–59" },
                { value: "60–69", label: "60–69" },
                { value: "70–79", label: "70–79" },
                { value: "80+", label: "80+" },
              ]}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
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
              label="Department needed"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              options={DEMO_DEPARTMENTS.map((d) => ({
                value: d.id,
                label: d.name,
              }))}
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
