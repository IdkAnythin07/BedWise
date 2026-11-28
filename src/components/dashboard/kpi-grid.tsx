import {
  BedDouble,
  CheckCircle2,
  Clock,
  Gauge,
  Sparkles,
  Users,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui";
import { motionClasses } from "@/lib/motion";
import { AnimatedNumber } from "./animated-number";

export interface KpiGridProps {
  totalCapacity: number;
  outOfServiceCount: number;
  availableCount: number;
  occupiedCount: number;
  cleaningReservedCount: number;
  pendingCount: number;
  longestWaitLabel: string;
  occupancyPct: number;
}

export function KpiGrid({
  totalCapacity,
  outOfServiceCount,
  availableCount,
  occupiedCount,
  cleaningReservedCount,
  pendingCount,
  longestWaitLabel,
  occupancyPct,
}: KpiGridProps) {
  const items = [
    {
      label: "Total capacity",
      value: totalCapacity,
      suffix: "",
      subtext:
        outOfServiceCount > 0
          ? `${outOfServiceCount} out of service`
          : "All beds operational",
      icon: BedDouble,
      tone: "bg-surface-subtle text-brand-primary",
    },
    {
      label: "Available now",
      value: availableCount,
      suffix: "",
      subtext: "Ready for placement",
      icon: CheckCircle2,
      tone: "bg-available-bg text-available-icon",
    },
    {
      label: "Occupied",
      value: occupiedCount,
      suffix: "",
      subtext: "Active inpatient care",
      icon: Users,
      tone: "bg-occupied-bg text-occupied-icon",
    },
    {
      label: "Cleaning / Reserved",
      value: cleaningReservedCount,
      suffix: "",
      subtext: "Turnover or held",
      icon: Sparkles,
      tone: "bg-cleaning-bg text-cleaning-icon",
    },
    {
      label: "Pending admissions",
      value: pendingCount,
      suffix: "",
      subtext: `Longest wait: ${longestWaitLabel}`,
      icon: Clock,
      tone: "bg-warning-bg text-warning-icon",
    },
    {
      label: "Occupancy",
      value: occupancyPct,
      suffix: "%",
      subtext: "Of operational capacity",
      icon: Gauge,
      tone: "bg-brand-tint text-brand-primary",
    },
  ];

  return (
    <section aria-label="Capacity summary metrics">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className={`shadow-soft ${motionClasses.cardHover}`}>
              <CardContent className="flex flex-col gap-3 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-ink-muted">
                    {item.label}
                  </span>
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.tone}`}
                  >
                    <Icon aria-hidden="true" className="h-4.5 w-4.5" />
                  </span>
                </div>
                <p className="tabular-data text-3xl font-bold tracking-tight text-ink-primary">
                  <AnimatedNumber value={item.value} suffix={item.suffix} />
                </p>
                <p className="text-xs text-ink-muted">{item.subtext}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
