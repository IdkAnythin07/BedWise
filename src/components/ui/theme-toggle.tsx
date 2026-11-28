"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { motionClasses } from "@/lib/motion";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

const emptySubscribe = () => () => {};

export interface ThemeToggleProps {
  className?: string;
}

/**
 * Accessible theme switcher ("Switch to light theme" / "Switch to dark theme")
 * with 44px touch target, Radix tooltip, and hydration-safe icon rendering.
 */
export function ThemeToggle({ className }: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const isDark = mounted ? resolvedTheme !== "light" : true;
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={() => setTheme(isDark ? "light" : "dark")}
          aria-label={label}
          className={cn(
            "relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border-default bg-surface-card text-ink-primary hover:bg-surface-raised hover:border-border-strong cursor-pointer",
            motionClasses.interactive,
            className,
          )}
        >
          <Sun
            aria-hidden="true"
            className={cn(
              "h-5 w-5 transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:transform-none",
              isDark
                ? "scale-100 rotate-0 opacity-100"
                : "pointer-events-none absolute scale-75 -rotate-90 opacity-0",
            )}
          />
          <Moon
            aria-hidden="true"
            className={cn(
              "h-5 w-5 transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:transform-none",
              !isDark
                ? "scale-100 rotate-0 opacity-100"
                : "pointer-events-none absolute scale-75 rotate-90 opacity-0",
            )}
          />
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
