import { AlertCircle, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

/** Accessible error banner/card with an optional retry button. */
export function ErrorState({
  title = "Something interrupted the checkup.",
  description = "We could not load this information right now. Please try again.",
  onRetry,
  retryLabel = "Try again",
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-4 rounded-2xl border border-critical-border bg-critical-bg/70 px-6 py-8 text-center",
        className,
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-card text-critical-icon shadow-soft">
        <AlertCircle aria-hidden="true" className="h-6 w-6" />
      </div>
      <div className="flex max-w-md flex-col gap-1.5">
        <h3 className="text-lg font-semibold text-critical-ink">{title}</h3>
        <p className="text-base text-ink-primary">{description}</p>
      </div>
      {onRetry ? (
        <Button variant="outline" onClick={onRetry}>
          <RotateCw aria-hidden="true" className="h-4 w-4" />
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
