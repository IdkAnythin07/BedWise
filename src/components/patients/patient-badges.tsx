import { Badge, type PriorityBadgeVariant } from "@/components/ui";
import type { PatientStatus, Priority } from "@/types";

const priorityVariantMap: Record<Priority, PriorityBadgeVariant> = {
  P1: "urgent",
  P2: "high",
  P3: "medium",
  P4: "low",
};

const priorityLabelMap: Record<Priority, string> = {
  P1: "P1 Critical",
  P2: "P2 High",
  P3: "P3 Standard",
  P4: "P4 Routine",
};

const PRIORITY_UNIFORM_CLASS = "min-w-32 justify-center whitespace-nowrap";
const STATUS_UNIFORM_CLASS = "min-w-28 justify-center whitespace-nowrap";

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <Badge variant={priorityVariantMap[priority]} className={PRIORITY_UNIFORM_CLASS}>
      {priorityLabelMap[priority]}
    </Badge>
  );
}

export function PatientStatusBadge({ status }: { status: PatientStatus }) {
  switch (status) {
    case "pending":
      return (
        <Badge variant="warning" className={STATUS_UNIFORM_CLASS}>
          Pending
        </Badge>
      );
    case "admitted":
      return (
        <Badge variant="available" className={STATUS_UNIFORM_CLASS}>
          Admitted
        </Badge>
      );
    case "discharged":
      return (
        <Badge variant="info" className={STATUS_UNIFORM_CLASS}>
          Discharged
        </Badge>
      );
  }
}
