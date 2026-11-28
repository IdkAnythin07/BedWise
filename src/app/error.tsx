"use client";

import { useEffect } from "react";
import { ErrorState, ThemeToggle } from "@/components/ui";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-xl items-center justify-center px-6 py-12">
      <div className="fixed right-4 top-4 z-50">
        <ThemeToggle />
      </div>
      <ErrorState
        title="Something interrupted the checkup."
        description="An unexpected issue occurred while loading this view. Please try again."
        onRetry={reset}
        retryLabel="Try again"
        className="w-full"
      />
    </main>
  );
}
