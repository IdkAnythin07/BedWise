import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { motionClasses } from "@/lib/motion";

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  description?: string;
}

/** Accessible checkbox with a minimum 44px touch target wrapper. */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox({ id, label, description, className, ...props }, ref) {
    const generatedId = useId();
    const checkboxId = id ?? generatedId;
    const descId = description ? `${checkboxId}-desc` : undefined;

    return (
      <label
        htmlFor={checkboxId}
        className={cn(
          "group inline-flex min-h-11 items-start gap-3 rounded-xl px-2 py-2 select-none cursor-pointer",
          "hover:bg-surface-subtle/70",
          props.disabled && "cursor-not-allowed opacity-60",
          motionClasses.interactive,
          className,
        )}
      >
        <input
          ref={ref}
          id={checkboxId}
          type="checkbox"
          aria-describedby={descId}
          className="mt-0.5 h-5 w-5 shrink-0 rounded-md border border-border-strong accent-brand-primary cursor-pointer disabled:cursor-not-allowed"
          {...props}
        />
        <span className="flex flex-col gap-0.5">
          <span className="text-base font-medium leading-snug text-ink-primary">
            {label}
          </span>
          {description ? (
            <span id={descId} className="text-sm leading-relaxed text-ink-muted">
              {description}
            </span>
          ) : null}
        </span>
      </label>
    );
  },
);
