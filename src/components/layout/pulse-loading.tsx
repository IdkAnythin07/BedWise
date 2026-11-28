import { Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";

export interface PulseLoadingProps {
  message?: string;
  subtitle?: string;
  showSkeletonPreview?: boolean;
  className?: string;
}

/** Calm code-drawn pulse-line loading screen with polite status announcement. */
export function PulseLoading({
  message = "Taking your pulse...",
  subtitle = "Preparing capacity and queue details",
  showSkeletonPreview = true,
  className,
}: PulseLoadingProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex min-h-[45vh] flex-col items-center justify-center gap-6 px-6 py-12 text-center animate-bedwise-page-enter motion-reduce:animate-none",
        className,
      )}
    >
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-border-subtle bg-surface-card px-8 py-6 shadow-card">
        <svg
          viewBox="0 0 240 60"
          fill="none"
          aria-hidden="true"
          className="h-14 w-56 text-brand-accent"
        >
          <path
            d="M4 34H54L68 18L84 48L102 10L120 50L136 26L150 34H236"
            stroke="currentColor"
            strokeOpacity="0.2"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M4 34H54L68 18L84 48L102 10L120 50L136 26L150 34H236"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="animate-bedwise-pulse-line motion-reduce:animate-none"
          />
        </svg>
        <div className="flex flex-col gap-1">
          <p className="text-base font-semibold text-ink-primary">{message}</p>
          {subtitle ? (
            <p className="text-sm text-ink-muted">{subtitle}</p>
          ) : null}
        </div>
      </div>

      {showSkeletonPreview ? (
        <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-3" aria-hidden="true">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : null}
    </div>
  );
}
