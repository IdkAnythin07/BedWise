import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { motionClasses } from "@/lib/motion";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hideLabel?: boolean;
  hint?: string;
  error?: string;
}

/** Accessible text input with a real label, optional hint/error, and 44px touch target. */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { id, label, hideLabel = false, hint, error, className, ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy =
    [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className={cn(
          "text-sm font-medium text-ink-secondary",
          hideLabel && "sr-only",
        )}
      >
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          "min-h-11 w-full rounded-xl border bg-surface-input px-3.5 py-2 text-base text-ink-primary placeholder:text-ink-subtle",
          "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-65",
          motionClasses.interactive,
          error
            ? "border-critical-icon bg-critical-bg/30"
            : "border-border-default hover:border-border-strong focus:border-brand-accent",
          className,
        )}
        {...props}
      />
      {hint && !error ? (
        <p id={hintId} className="text-sm text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-sm font-medium text-critical-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
});
