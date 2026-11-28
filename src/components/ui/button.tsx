import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { motionClasses } from "@/lib/motion";
import { Spinner } from "./spinner";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingLabel?: string;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-primary text-ink-on-primary shadow-soft hover:bg-brand-primary-hover active:translate-y-px",
  secondary:
    "bg-action-secondary-bg text-action-secondary-ink border border-border-default hover:bg-action-secondary-hover active:translate-y-px",
  outline:
    "bg-surface-card text-ink-secondary border border-border-default hover:bg-surface-subtle hover:border-border-strong",
  ghost:
    "bg-transparent text-ink-secondary hover:bg-surface-subtle",
  danger:
    "bg-critical-ink text-ink-on-primary shadow-soft hover:opacity-95 active:translate-y-px",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-11 sm:min-h-9 px-3.5 text-sm rounded-xl",
  md: "min-h-11 sm:min-h-10 px-4.5 text-base rounded-xl",
  lg: "min-h-12 px-6 text-base rounded-2xl",
};

/** Primary interactive button with 44px mobile touch targets and loading state. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      loadingLabel = "Taking your pulse...",
      disabled,
      type = "button",
      children,
      ...props
    },
    ref,
  ) {
    const isDisabled = Boolean(disabled || loading);

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap select-none cursor-pointer",
          "disabled:cursor-not-allowed disabled:opacity-55",
          motionClasses.interactive,
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      >
        {loading ? <Spinner size="sm" label={loadingLabel} /> : null}
        {children}
      </button>
    );
  },
);
