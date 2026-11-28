import type { ReactNode } from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { ImageSlot, type ImageSlotProps } from "./image-slot";

export interface EmptyStateProps {
  title?: string;
  description?: string;
  action?: ReactNode;
  imageSlot?: ImageSlotProps;
  className?: string;
}

/**
 * Calm empty state defaulting to the BedWise microcopy
 * "No symptoms of data found.".
 */
export function EmptyState({
  title = "No symptoms of data found.",
  description = "Try adjusting your filters or check back once new updates arrive.",
  action,
  imageSlot,
  className,
}: EmptyStateProps) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border-default bg-surface-subtle/60 px-6 py-10 text-center",
        className,
      )}
    >
      {imageSlot ? (
        <ImageSlot {...imageSlot} className="w-full max-w-sm" />
      ) : (
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-tint text-brand-primary">
          <Inbox aria-hidden="true" className="h-6 w-6" />
        </div>
      )}
      <div className="flex max-w-md flex-col gap-1.5">
        <h3 className="text-lg font-semibold text-ink-primary">{title}</h3>
        {description ? (
          <p className="text-base text-ink-muted">{description}</p>
        ) : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
