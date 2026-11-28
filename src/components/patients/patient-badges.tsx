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

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <Badge variant={priorityVariantMap[priority]}>
      {priorityLabelMap[priority]}
    </Badge>
  );
}

export function PatientStatusBadge({ status }: { status: PatientStatus }) {
  switch (status) {
    case "pending":
      return <Badge variant="warning">Pending</Badge>;
    case "admitted":
      return <Badge variant="available">Admitted</Badge>;
    case "discharged":
      return <Badge variant="info">Discharged</Badge>;
  }
}
