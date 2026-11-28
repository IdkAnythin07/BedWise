"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/motion";

export interface AnimatedNumberProps {
  value: number;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

/**
 * Smoothly interpolates numeric KPI changes (<= 400ms) while jumping
 * immediately when `prefers-reduced-motion` is enabled.
 */
export function AnimatedNumber({
  value,
  suffix = "",
  durationMs = 300,
  className,
}: AnimatedNumberProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    if (reducedMotion || currentRef.current === value) {
      currentRef.current = value;
      const id = requestAnimationFrame(() => setDisplayValue(value));
      return () => cancelAnimationFrame(id);
    }

    const from = currentRef.current;
    const to = value;
    const clampedDuration = Math.min(Math.max(durationMs, 100), 400);
    const start = performance.now();
    let frameId = 0;

    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / clampedDuration, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(from + (to - from) * eased);
      currentRef.current = next;
      setDisplayValue(next);

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        currentRef.current = to;
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [value, durationMs, reducedMotion]);

  return (
    <span className={className}>
      {displayValue}
      {suffix}
    </span>
  );
}
