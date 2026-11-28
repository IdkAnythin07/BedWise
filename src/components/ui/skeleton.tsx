import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** Loading skeleton block using opacity-only pulse (disabled under reduced motion). */
export function Skeleton({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-bedwise-pulse rounded-xl bg-surface-muted motion-reduce:animate-none",
        className,
      )}
      {...props}
    />
  );
}
