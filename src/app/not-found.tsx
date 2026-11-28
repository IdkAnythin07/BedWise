import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ImageSlot, ThemeToggle } from "@/components/ui";

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center gap-8 px-6 py-12 text-center">
      <div className="fixed right-4 top-4 z-50">
        <ThemeToggle />
      </div>
      <div className="flex flex-col items-center gap-4">
        <svg
          viewBox="0 0 280 48"
          fill="none"
          aria-hidden="true"
          className="h-12 w-64 text-brand-accent"
        >
          <path
            d="M4 28H64L74 22L84 32L94 28H276"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="272" cy="28" r="4" fill="currentColor" className="text-ink-secondary" />
        </svg>

        <p className="tabular-data text-sm font-semibold uppercase tracking-widest text-ink-muted">
          404 · Page not found
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-ink-primary sm:text-4xl">
          Looks like this page has flatlined.
        </h1>
        <p className="max-w-md text-base text-ink-muted">
          The route you requested could not be found. Return to the dashboard to
          check live sample bed capacity.
        </p>
      </div>

      <ImageSlot
        src="/images/pexels-stephentcandrews-9765437.jpg"
        alt="Quiet indoor architectural hallway"
        credit="Stephen Andrews on Pexels (see public/images/CREDITS.md)"
        className="w-full max-w-md"
      />

      <Link
        href="/dashboard"
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-base font-medium text-ink-on-primary shadow-soft transition-colors hover:bg-brand-primary-hover"
      >
        <ArrowLeft aria-hidden="true" className="h-4.5 w-4.5" />
        <span>Back to Dashboard</span>
      </Link>
    </main>
  );
}
