"use client";

import { AlertTriangle } from "lucide-react";
import { useActiveDataSource } from "@/lib/data";

/**
 * Visible warning banner shown when live mode falls back to browser demo data.
 * Never falls back silently.
 */
export function DataFallbackBanner() {
  const { isFallback } = useActiveDataSource();
  if (!isFallback) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-warning-border bg-warning-bg px-4 py-2.5 text-sm font-medium text-warning-ink sm:px-6 lg:px-8"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-2">
        <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0 text-warning-icon" />
        <span>Live database unreachable. Showing browser demo data.</span>
      </div>
    </div>
  );
}
