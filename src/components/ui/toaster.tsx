"use client";

import { useTheme } from "next-themes";
import { Toaster as SonnerToaster, toast } from "sonner";

export { toast };

/** App-wide toast container styled with BedWise tokens and polite aria-live announcements. */
export function Toaster() {
  const { resolvedTheme } = useTheme();

  return (
    <SonnerToaster
      theme={resolvedTheme === "light" ? "light" : "dark"}
      position="bottom-right"
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "rounded-2xl border border-border-subtle bg-surface-raised text-ink-primary shadow-elevated font-sans text-base",
          title: "font-semibold text-ink-primary",
          description: "text-sm text-ink-muted",
          actionButton:
            "rounded-xl bg-brand-primary text-ink-on-primary px-3 py-1.5 text-sm font-medium",
          cancelButton:
            "rounded-xl bg-surface-subtle text-ink-secondary px-3 py-1.5 text-sm font-medium",
          closeButton:
            "border-border-subtle bg-surface-raised text-ink-muted hover:text-ink-primary",
        },
      }}
    />
  );
}
