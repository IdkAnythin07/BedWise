import { Wrench } from "lucide-react";
import { Badge } from "@/components/ui";
import type { BedStatus } from "@/types";

export function BedStatusBadge({ status }: { status: BedStatus }) {
  switch (status) {
    case "available":
      return <Badge variant="available">Available</Badge>;
    case "occupied":
      return <Badge variant="occupied">Occupied</Badge>;
    case "cleaning":
      return <Badge variant="cleaning">Cleaning</Badge>;
    case "reserved":
      return <Badge variant="reserved">Reserved</Badge>;
    case "out_of_service":
      return (
        <Badge variant="critical" icon={Wrench}>
          Out of service
        </Badge>
      );
  }
}
