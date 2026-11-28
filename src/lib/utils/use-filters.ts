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

  const filters = useMemo(() => {
    const result = { ...defaults };
    for (const key of Object.keys(defaults) as Array<keyof T>) {
      const param = searchParams.get(String(key));
      if (param !== null) {
        result[key] = param as T[keyof T];
      }
    }
    return result;
  }, [defaults, searchParams]);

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
        if (!value || value === defaults[key]) {
          params.delete(String(key));
        } else {
          params.set(String(key), value);
        }
      });
    },
    [defaults, updateParams],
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
      for (const key of Object.keys(defaults)) {
        params.delete(key);
      }
    });
  }, [defaults, updateParams]);

  const activeChips = useMemo<FilterChip[]>(() => {
    const chips: FilterChip[] = [];
    for (const key of Object.keys(defaults) as Array<keyof T>) {
      const val = filters[key];
      if (val && val !== defaults[key]) {
        chips.push({
          key: String(key),
          label: labels?.[key] ?? String(key),
          value: val,
        });
      }
    }
    return chips;
  }, [defaults, filters, labels]);

  return {
    filters,
    setFilter,
    clearFilter,
    resetFilters,
    activeChips,
    hasActiveFilters: activeChips.length > 0,
  };
}
