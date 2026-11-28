"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BedDouble, Users } from "lucide-react";
import { Badge, SearchInput } from "@/components/ui";
import { useBeds, usePatients } from "@/lib/data";
import { cn } from "@/lib/utils";

interface ComboboxOption {
  id: string;
  group: "patients" | "beds";
  title: string;
  subtitle: string;
  href: string;
}

/**
 * Accessible combobox search in the top bar showing grouped patient and bed
 * matches with ArrowUp / ArrowDown / Enter / Escape keyboard navigation.
 */
export function TopbarSearch({ instanceId }: { instanceId: string }) {
  const router = useRouter();
  const bedsQuery = useBeds();
  const patientsQuery = usePatients();

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const { patientOptions, bedOptions, allOptions } = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        patientOptions: [] as ComboboxOption[],
        bedOptions: [] as ComboboxOption[],
        allOptions: [] as ComboboxOption[],
      };
    }

    const pMatches: ComboboxOption[] = patientsQuery.data
      .filter((p) => {
        const hay = `${p.id} ${p.preferredDepartmentId} ${p.clinicalSummary}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 4)
      .map((p) => ({
        id: `patient-${p.id}`,
        group: "patients",
        title: p.id,
        subtitle: `${p.priority} · ${p.preferredDepartmentId.toUpperCase()} · ${p.status}`,
        href: `/patients?q=${encodeURIComponent(p.id)}`,
      }));

    const bMatches: ComboboxOption[] = bedsQuery.data
      .filter((b) => {
        const hay = `${b.code} ${b.departmentName} ${b.room} ${b.assignedPatientId ?? ""}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 4)
      .map((b) => ({
        id: `bed-${b.id}`,
        group: "beds",
        title: b.code,
        subtitle: `${b.departmentName} · ${b.status}`,
        href: `/beds?q=${encodeURIComponent(b.code)}`,
      }));

    return {
      patientOptions: pMatches,
      bedOptions: bMatches,
      allOptions: [...pMatches, ...bMatches],
    };
  }, [bedsQuery.data, patientsQuery.data, query]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const showDropdown = open && query.trim().length > 0;
  const clampedIndex =
    allOptions.length > 0 ? Math.min(activeIndex, allOptions.length - 1) : -1;
  const activeOption =
    clampedIndex >= 0 ? allOptions[clampedIndex] : undefined;

  function selectOption(option: ComboboxOption) {
    setOpen(false);
    setQuery("");
    router.push(option.href);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!showDropdown && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      if (query.trim().length > 0) {
        setOpen(true);
      }
      return;
    }

    if (!showDropdown) return;

    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      return;
    }

    if (allOptions.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % allOptions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + allOptions.length) % allOptions.length);
    } else if (event.key === "Enter" && activeOption) {
      event.preventDefault();
      selectOption(activeOption);
    }
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <SearchInput
        id={`topbar-search-${instanceId}`}
        label="Search patients and beds"
        hideLabel
        role="combobox"
        aria-expanded={showDropdown}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={
          showDropdown && activeOption
            ? `${listboxId}-${activeOption.id}`
            : undefined
        }
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setActiveIndex(0);
          setOpen(true);
        }}
        onClear={() => {
          setQuery("");
          setOpen(false);
        }}
        onKeyDown={handleKeyDown}
      />

      {showDropdown ? (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Search results"
          className="absolute left-0 right-0 z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-border-subtle bg-surface-raised p-2 shadow-elevated animate-bedwise-menu-enter motion-reduce:animate-none"
        >
          {allOptions.length === 0 ? (
            <p className="px-3 py-4 text-center text-sm text-ink-muted">
              No symptoms of data found.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {patientOptions.length > 0 ? (
                <div role="group" aria-label="Patients">
                  <div className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    <Users aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Patients</span>
                  </div>
                  {patientOptions.map((opt) => {
                    const index = allOptions.indexOf(opt);
                    const isActive = index === clampedIndex;
                    return (
                      <button
                        key={opt.id}
                        id={`${listboxId}-${opt.id}`}
                        role="option"
                        type="button"
                        aria-selected={isActive}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => selectOption(opt)}
                        className={cn(
                          "flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm cursor-pointer",
                          isActive
                            ? "bg-brand-tint/70 text-ink-primary"
                            : "text-ink-primary hover:bg-surface-subtle",
                        )}
                      >
                        <span className="tabular-data font-mono font-semibold">
                          {opt.title}
                        </span>
                        <Badge variant="info">{opt.subtitle}</Badge>
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {bedOptions.length > 0 ? (
                <div role="group" aria-label="Beds">
                  <div className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    <BedDouble aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Beds</span>
                  </div>
                  {bedOptions.map((opt) => {
                    const index = allOptions.indexOf(opt);
                    const isActive = index === clampedIndex;
                    return (
                      <button
                        key={opt.id}
                        id={`${listboxId}-${opt.id}`}
                        role="option"
                        type="button"
                        aria-selected={isActive}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => selectOption(opt)}
                        className={cn(
                          "flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm cursor-pointer",
                          isActive
                            ? "bg-brand-tint/70 text-ink-primary"
                            : "text-ink-primary hover:bg-surface-subtle",
                        )}
                      >
                        <span className="tabular-data font-mono font-semibold">
                          {opt.title}
                        </span>
                        <span className="text-xs text-ink-muted">
                          {opt.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
