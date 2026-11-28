"use client";

import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { motionClasses } from "@/lib/motion";

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  hideLabel?: boolean;
  onClear?: () => void;
}

/**
 * Search input with a real accessible label and default placeholder
 * "Diagnose your curiosity...".
 */
export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  function SearchInput(
    {
      id,
      label = "Search",
      hideLabel = false,
      placeholder = "Diagnose your curiosity...",
      value,
      onClear,
      className,
      ...props
    },
    ref,
  ) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const hasValue = typeof value === "string" ? value.length > 0 : false;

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
        <div className="relative flex items-center">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 h-4.5 w-4.5 text-brand-accent"
          />
          <input
            ref={ref}
            id={inputId}
            type="search"
            value={value}
            placeholder={placeholder}
            className={cn(
              "min-h-11 w-full rounded-xl border border-border-default bg-surface-input pl-10 pr-11 py-2 text-base text-ink-primary placeholder:text-ink-subtle",
              "hover:border-border-strong focus:border-brand-accent",
              "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-65",
              motionClasses.interactive,
              className,
            )}
            {...props}
          />
          {hasValue && onClear ? (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear search"
              className={cn(
                "absolute right-1 inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink-primary cursor-pointer",
                motionClasses.interactive,
              )}
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>
    );
  },
);
