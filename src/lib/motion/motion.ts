"use client";

import { useEffect, useState } from "react";

/**
 * Motion constants aligned with BedWise UX rules:
 * 150–300ms subtle transitions using opacity and transform only.
 */
export const MOTION_DURATION = {
  fast: 150,
  normal: 220,
  slow: 300,
} as const;

export const MOTION_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

export const motionClasses = {
  fadeTransform:
    "transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none",
  fade: "transition-opacity duration-200 ease-out motion-reduce:transition-none",
  interactive:
    "transition-[opacity,transform,background-color,border-color,box-shadow] duration-150 ease-out motion-reduce:transition-none motion-reduce:transform-none",
  cardHover:
    "transition-[opacity,transform,border-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-card motion-reduce:transition-none motion-reduce:transform-none",
} as const;

/**
 * Subscribe to the user's `prefers-reduced-motion` media query.
 * Defaults to `false` during SSR and updates safely on the client.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mediaQuery.matches);
    update();
    mediaQuery.addEventListener("change", update);
    return () => mediaQuery.removeEventListener("change", update);
  }, []);

  return reduced;
}
