export interface HealthCheckPayload {
  ok: boolean;
  supabaseReachable?: boolean;
  allowDemoFallback?: boolean;
  code?: string;
}

export interface FallbackDecision {
  useDemoFallback: boolean;
  reason?: string;
}

/**
 * Pure decision helper for live-mode health checks.
 * Never falls back silently: when fallback is active, the UI must show a banner.
 */
export function evaluateLiveFallback(
  health: HealthCheckPayload | null,
  networkFailed = false,
): FallbackDecision {
  if (networkFailed || !health) {
    return {
      useDemoFallback: true,
      reason: "Live database unreachable. Showing browser demo data.",
    };
  }

  if (health.ok) {
    return { useDemoFallback: false };
  }

  if (health.allowDemoFallback !== false) {
    return {
      useDemoFallback: true,
      reason: "Live database unreachable. Showing browser demo data.",
    };
  }

  return { useDemoFallback: false };
}

export class LiveBedUnavailableError extends Error {
  readonly code = "bed_unavailable" as const;

  constructor(message = "Bed is not available for assignment.") {
    super(message);
    this.name = "LiveBedUnavailableError";
  }
}
