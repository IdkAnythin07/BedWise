import { Wrench } from "lucide-react";
import { Badge } from "@/components/ui";
import type { BedStatus } from "@/types";

const UNIFORM_CLASS = "min-w-36 justify-center whitespace-nowrap";

export function BedStatusBadge({ status }: { status: BedStatus }) {
  switch (status) {
    case "available":
      return (
        <Badge variant="available" className={UNIFORM_CLASS}>
          Available
        </Badge>
      );
    case "occupied":
      return (
        <Badge variant="occupied" className={UNIFORM_CLASS}>
          Occupied
        </Badge>
      );
    case "cleaning":
      return (
        <Badge variant="cleaning" className={UNIFORM_CLASS}>
          Cleaning
        </Badge>
      );
    case "reserved":
      return (
        <Badge variant="reserved" className={UNIFORM_CLASS}>
          Reserved
        </Badge>
      );
    case "out_of_service":
      return (
        <Badge variant="critical" icon={Wrench} className={UNIFORM_CLASS}>
          Out of service
        </Badge>
      );
  }
}
