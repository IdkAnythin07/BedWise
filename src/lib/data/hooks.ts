"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { ActivityEvent, Alert, Bed, Patient } from "@/types";
import { dataProvider, getDataSourceMode } from "./provider";
import { simulateDemoTick } from "./demo-provider";
import {
  getActiveDataSourceLabel,
  isLiveDemoFallbackActive,
  subscribeDataSourceChange,
} from "./live-provider";

export interface QueryState<T> {
  data: T[];
  isLoading: boolean;
  isEmpty: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

function useProviderQuery<T>(fetcher: () => Promise<T[]>): QueryState<T> {
  const [data, setData] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetcher();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to load data."));
    } finally {
      setIsLoading(false);
    }
  }, [fetcher]);

  useEffect(() => {
    let active = true;

    const sync = async () => {
      try {
        const result = await fetcher();
        if (!active) return;
        setData(result);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err : new Error("Failed to load data."),
        );
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void sync();
    const unsubscribe = dataProvider.subscribe(() => {
      void sync();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [fetcher]);

  return {
    data,
    isLoading,
    isEmpty: !isLoading && !error && data.length === 0,
    error,
    refetch,
  };
}

export function useBeds(): QueryState<Bed> {
  const fetcher = useCallback(() => dataProvider.getBeds(), []);
  return useProviderQuery(fetcher);
}

export function usePatients(): QueryState<Patient> {
  const fetcher = useCallback(() => dataProvider.getPatients(), []);
  return useProviderQuery(fetcher);
}

export function useAlerts(): QueryState<Alert> {
  const fetcher = useCallback(() => dataProvider.getAlerts(), []);
  return useProviderQuery(fetcher);
}

export function useActivity(): QueryState<ActivityEvent> {
  const fetcher = useCallback(() => dataProvider.getActivity(), []);
  return useProviderQuery(fetcher);
}

/**
 * Optional simulated live-update ticker in demo mode.
 * Periodically advances a cleaning bed to available so UI updates can be observed.
 */
export function useDemoTicker(enabled = false, intervalMs = 15_000): void {
  useEffect(() => {
    if (!enabled || getDataSourceMode() !== "demo") return;

    const timer = setInterval(() => {
      simulateDemoTick();
    }, intervalMs);

    return () => clearInterval(timer);
  }, [enabled, intervalMs]);
}

const getServerDataSourceLabel = () =>
  getDataSourceMode() === "live" ? "Supabase demo copy" : "Browser demo";

/** Returns the active sample-data source label and whether live fallback is active. */
export function useActiveDataSource(): {
  label: "Browser demo" | "Supabase demo copy";
  isFallback: boolean;
} {
  const label = useSyncExternalStore(
    subscribeDataSourceChange,
    getActiveDataSourceLabel,
    getServerDataSourceLabel,
  );
  const isFallback = useSyncExternalStore(
    subscribeDataSourceChange,
    isLiveDemoFallbackActive,
    () => false,
  );
  return { label, isFallback };
}
