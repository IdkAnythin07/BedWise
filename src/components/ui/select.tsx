import { forwardRef, useId, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { motionClasses } from "@/lib/motion";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  hideLabel?: boolean;
  hint?: string;
  error?: string;
  options?: SelectOption[];
  placeholder?: string;
}

/** Accessible native select with real label, custom chevron, and 44px touch target. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select(
    {
      id,
      label,
      hideLabel = false,
      hint,
      error,
      options,
      placeholder,
      children,
      className,
      ...props
    },
    ref,
  ) {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const hintId = hint ? `${selectId}-hint` : undefined;
    const errorId = error ? `${selectId}-error` : undefined;
    const describedBy =
      [errorId, hintId].filter(Boolean).join(" ") || undefined;

    return (
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={selectId}
          className={cn(
            "text-sm font-medium text-ink-secondary",
            hideLabel && "sr-only",
          )}
        >
          {label}
        </label>
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={cn(
              "min-h-11 w-full appearance-none rounded-xl border bg-surface-input pl-3.5 pr-10 py-2 text-base text-ink-primary",
              "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-65",
              motionClasses.interactive,
              error
                ? "border-critical-icon bg-critical-bg/30"
                : "border-border-default hover:border-border-strong focus:border-brand-accent",
              className,
            )}
            {...props}
          >
            {placeholder ? (
              <option value="" disabled>
                {placeholder}
              </option>
            ) : null}
            {options
              ? options.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled}
                  >
                    {opt.label}
                  </option>
                ))
              : children}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute right-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-brand-accent"
          />
        </div>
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
  },
);
