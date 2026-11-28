import { Activity } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from "@/components/ui";
import type { ActivityEvent } from "@/types";
import { formatRelativeTime } from "./time-format";

export function RecentActivity({
  events,
  referenceMs,
}: {
  events: ActivityEvent[];
  referenceMs: number;
}) {
  const latest = events.slice(0, 10);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent allocation activity</CardTitle>
        <CardDescription>
          Latest 10 verified assignments, releases, and housekeeping updates.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {latest.length === 0 ? (
          <EmptyState />
        ) : (
          <ul className="flex flex-col divide-y divide-border-subtle">
            {latest.map((event) => (
              <li
                key={event.id}
                className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-subtle text-brand-accent">
                    <Activity aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <p className="text-sm font-medium text-ink-primary">
                      {event.summary}
                    </p>
                    <p className="text-xs text-ink-muted">{event.actor}</p>
                  </div>
                </div>
                <span className="tabular-data shrink-0 text-xs font-medium text-ink-muted">
                  {formatRelativeTime(event.timestamp, referenceMs)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
