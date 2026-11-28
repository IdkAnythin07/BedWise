import { cn } from "@/lib/utils";

export interface PulseLoadingProps {
  message?: string;
  className?: string;
}

/** Calm code-drawn pulse-line loading indicator with polite status announcement. */
export function PulseLoading({
  message = "Taking your pulse...",
  className,
}: PulseLoadingProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex min-h-[40vh] flex-col items-center justify-center gap-4 px-6 py-12 text-center",
        className,
      )}
    >
      <svg
        viewBox="0 0 240 60"
        fill="none"
        aria-hidden="true"
        className="h-14 w-56 text-brand-accent"
      >
        <path
          d="M4 34H54L68 18L84 48L102 10L120 50L136 26L150 34H236"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-bedwise-pulse-line motion-reduce:animate-none"
        />
      </svg>
      <p className="text-base font-medium text-ink-secondary">{message}</p>
    </div>
  );
}
