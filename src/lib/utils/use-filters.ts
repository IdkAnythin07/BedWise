"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export interface FilterChip {
  key: string;
  label: string;
  value: string;
}

export interface UseFiltersOptions<T extends Record<string, string>> {
  defaults: T;
  labels?: Partial<Record<keyof T, string>>;
}

/**
 * Shared URL-synced filter hook for /beds and /patients.
 * Reads from and writes to Next.js searchParams without full page reloads.
 */
export function useFilters<T extends Record<string, string>>({
  defaults,
  labels,
}: UseFiltersOptions<T>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Value-stabilize defaults & labels so inline object literals don't churn callbacks
  const defaultsKey = JSON.stringify(defaults);
  const stableDefaults = useMemo(
    () => JSON.parse(defaultsKey) as T,
    [defaultsKey],
  );
  const labelsKey = JSON.stringify(labels ?? {});
  const stableLabels = useMemo(
    () => JSON.parse(labelsKey) as Partial<Record<keyof T, string>>,
    [labelsKey],
  );

  const filters = useMemo(() => {
    const result = { ...stableDefaults };
    for (const key of Object.keys(stableDefaults) as Array<keyof T>) {
      const param = searchParams.get(String(key));
      if (param !== null) {
        result[key] = param as T[keyof T];
      }
    }
    return result;
  }, [stableDefaults, searchParams]);

  const updateParams = useCallback(
    (mutator: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(searchParams.toString());
      mutator(params);
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    },
    [pathname, router, searchParams],
  );

  const setFilter = useCallback(
    <K extends keyof T>(key: K, value: T[K]) => {
      updateParams((params) => {
        if (!value || value === stableDefaults[key]) {
          params.delete(String(key));
        } else {
          params.set(String(key), value);
        }
      });
    },
    [stableDefaults, updateParams],
  );

  const clearFilter = useCallback(
    (key: keyof T) => {
      updateParams((params) => {
        params.delete(String(key));
      });
    },
    [updateParams],
  );

  const resetFilters = useCallback(() => {
    updateParams((params) => {
      for (const key of Object.keys(stableDefaults)) {
        params.delete(key);
      }
    });
  }, [stableDefaults, updateParams]);

  const activeChips = useMemo<FilterChip[]>(() => {
    const chips: FilterChip[] = [];
    for (const key of Object.keys(stableDefaults) as Array<keyof T>) {
      const val = filters[key];
      if (val && val !== stableDefaults[key]) {
        chips.push({
          key: String(key),
          label: stableLabels[key] ?? String(key),
          value: val,
        });
      }
    }
    return chips;
  }, [stableDefaults, filters, stableLabels]);

  return {
    filters,
    setFilter,
    clearFilter,
    resetFilters,
    activeChips,
    hasActiveFilters: activeChips.length > 0,
  };
}
