export function formatRelativeTime(
  isoTimestamp: string,
  referenceMs: number,
): string {
  const targetMs = Date.parse(isoTimestamp);
  if (Number.isNaN(targetMs)) return "just now";

  const diffMinutes = Math.max(0, Math.round((referenceMs - targetMs) / 60_000));
  if (diffMinutes < 1) return "just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  if (hours < 24) {
    return mins > 0 ? `${hours}h ${mins}m ago` : `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function formatWaitDuration(
  waitingSinceIso: string,
  referenceMs: number,
): string {
  const startMs = Date.parse(waitingSinceIso);
  if (Number.isNaN(startMs)) return "0m";

  const diffMinutes = Math.max(0, Math.round((referenceMs - startMs) / 60_000));
  if (diffMinutes < 60) return `${diffMinutes}m`;

  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}
