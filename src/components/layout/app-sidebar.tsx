"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { motionClasses } from "@/lib/motion";
import { APP_NAV_ITEMS } from "./nav-items";

export function BrandMark() {
  return (
    <Link
      href="/dashboard"
      className="inline-flex min-h-11 items-center gap-2.5 rounded-xl px-2 text-lg font-bold tracking-tight text-brand-primary"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-primary text-ink-on-primary shadow-soft">
        <svg
          viewBox="0 0 28 20"
          fill="none"
          aria-hidden="true"
          className="h-5 w-6"
        >
          <path
            d="M2 11H7L9.5 5.5L13 15.5L16.5 3.5L19.5 13L21.5 11H26"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span>BedWise</span>
    </Link>
  );
}

/** Primary navigation links shared between the desktop sidebar and mobile drawer. */
export function PrimaryNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <ul className="flex flex-col gap-1.5">
      {APP_NAV_ITEMS.map((item) => {
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;

        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2 text-base font-medium",
                motionClasses.interactive,
                isActive
                  ? "bg-brand-primary text-ink-on-primary shadow-soft"
                  : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary",
              )}
            >
              <Icon
                aria-hidden="true"
                className={cn(
                  "h-5 w-5 shrink-0",
                  isActive ? "text-brand-highlight" : "text-brand-accent",
                )}
              />
              <span>{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Desktop sidebar landmark. */
export function AppSidebar() {
  return (
    <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-border-subtle lg:bg-surface-card lg:px-4 lg:py-6">
      <div className="mb-6">
        <BrandMark />
      </div>

      <nav aria-label="Primary navigation" className="flex-1">
        <PrimaryNavLinks />
      </nav>

      <div className="mt-6 rounded-2xl border border-border-subtle bg-brand-tint/45 p-4">
        <p className="text-sm font-semibold text-ink-primary">
          Decision support only
        </p>
        <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
          Staff verify and confirm every bed assignment. Nothing is ever
          auto-assigned.
        </p>
      </div>
    </aside>
  );
}
