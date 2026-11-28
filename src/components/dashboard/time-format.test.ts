import { describe, expect, it } from "vitest";
import { formatRelativeTime, formatWaitDuration } from "./time-format";

describe("time-format helpers", () => {
  const refMs = Date.parse("2026-11-28T14:00:00.000Z");

  it("formats relative timestamps accurately", () => {
    expect(formatRelativeTime("invalid-date", refMs)).toBe("just now");
    expect(formatRelativeTime("2026-11-28T14:00:00.000Z", refMs)).toBe("just now");
    expect(formatRelativeTime("2026-11-28T13:45:00.000Z", refMs)).toBe("15m ago");
    expect(formatRelativeTime("2026-11-28T12:00:00.000Z", refMs)).toBe("2h ago");
    expect(formatRelativeTime("2026-11-28T11:30:00.000Z", refMs)).toBe("2h 30m ago");
    expect(formatRelativeTime("2026-11-26T14:00:00.000Z", refMs)).toBe("2d ago");
  });

  it("formats wait durations accurately", () => {
    expect(formatWaitDuration("invalid-date", refMs)).toBe("0m");
    expect(formatWaitDuration("2026-11-28T13:18:00.000Z", refMs)).toBe("42m");
    expect(formatWaitDuration("2026-11-28T12:00:00.000Z", refMs)).toBe("2h");
    expect(formatWaitDuration("2026-11-28T11:45:00.000Z", refMs)).toBe("2h 15m");
  });
});
