import { cn } from "@/lib/utils";
import { motionClasses } from "@/lib/motion";

export type ProgressTone = "brand" | "available" | "warning" | "critical";

export interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  showValue?: boolean;
  tone?: ProgressTone;
  className?: string;
}

const toneClasses: Record<ProgressTone, string> = {
  brand: "bg-brand-accent",
  available: "bg-available-icon",
  warning: "bg-warning-icon",
  critical: "bg-critical-icon",
};

/** Accessible progress bar with tabular numeric percentage readout. */
export function ProgressBar({
  value,
  max = 100,
  label,
  showValue = true,
  tone = "brand",
  className,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percent = Math.round((clamped / safeMax) * 100);

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label || showValue ? (
        <div className="flex items-center justify-between gap-2 text-sm">
          {label ? (
            <span className="font-medium text-ink-secondary">{label}</span>
          ) : (
            <span />
          )}
          {showValue ? (
            <span className="tabular-data font-semibold text-ink-primary">
              {percent}%
            </span>
          ) : null}
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-label={label ?? "Progress"}
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted"
      >
        <div
          className={cn(
            "h-full rounded-full",
            motionClasses.fadeTransform,
            toneClasses[tone],
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
