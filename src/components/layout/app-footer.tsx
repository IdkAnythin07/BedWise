"use client";

import { useState } from "react";
import { Input, SubmitButton, toast } from "@/components/ui";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Footer with the BedWise newsletter demo block.
 * Validates email client-side and shows a success toast without storing or sending data.
 */
export function AppFooter() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = email.trim();

    if (!trimmed) {
      setError("Please enter an email address.");
      return;
    }

    if (!EMAIL_PATTERN.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }

    setError(undefined);
    setEmail("");
    toast.success("You're in tip-top condition!", {
      description: "Demo only — nothing was stored or sent.",
    });
  }

  return (
    <footer className="border-t border-border-subtle bg-surface-card px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-md">
          <h2 className="text-lg font-semibold text-ink-primary">
            A healthy dose of updates.
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            Demo preview only: nothing is stored or sent when you submit this
            form.
          </p>
        </div>

        <form
          noValidate
          onSubmit={handleSubmit}
          className="flex w-full max-w-lg flex-col gap-3 sm:flex-row sm:items-start"
        >
          <div className="flex-1">
            <Input
              label="Work email for updates"
              type="email"
              placeholder="staff@example.org"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(undefined);
              }}
              error={error}
            />
          </div>
          <div className="sm:pt-6">
            <SubmitButton className="w-full sm:w-auto" />
          </div>
        </form>
      </div>
    </footer>
  );
}
