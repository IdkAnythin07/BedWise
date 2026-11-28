"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface ImageSlotProps {
  src?: string;
  alt: string;
  credit: string;
  aspectClassName?: string;
  className?: string;
}

/**
 * Placeholder/frame for licensed photography (login, 404, maintenance, empty states).
 * Never fabricates imagery; renders a calm code-drawn pulse-line graphic when no
 * licensed image `src` is provided or when loading fails.
 */
export function ImageSlot({
  src,
  alt,
  credit,
  aspectClassName = "aspect-[16/10]",
  className,
}: ImageSlotProps) {
  const [hasError, setHasError] = useState(false);
  const showImage = Boolean(src) && !hasError;

  return (
    <figure
      className={cn(
        "overflow-hidden rounded-2xl border border-border-subtle bg-surface-subtle shadow-soft",
        className,
      )}
    >
      <div
        className={cn(
          "relative flex w-full items-center justify-center bg-gradient-to-br from-brand-tint/70 via-surface-subtle to-brand-highlight/30",
          aspectClassName,
        )}
      >
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            onError={() => setHasError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            role="img"
            aria-label={alt}
            className="flex flex-col items-center justify-center gap-3 px-6 py-6 text-center"
          >
            <svg
              viewBox="0 0 220 56"
              fill="none"
              aria-hidden="true"
              className="h-12 w-48 text-brand-accent"
            >
              <path
                d="M4 32H46L58 18L72 44L88 10L104 46L118 24L130 32H216"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="130" cy="32" r="4" fill="#433878" />
            </svg>
            <p className="max-w-xs text-sm font-medium text-ink-secondary">
              {alt}
            </p>
          </div>
        )}
      </div>
      <figcaption className="border-t border-border-subtle bg-surface-card px-4 py-2 text-xs text-ink-muted">
        Credit: {credit}
      </figcaption>
    </figure>
  );
}
