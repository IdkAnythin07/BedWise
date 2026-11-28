import { ImageSlot, ThemeToggle } from "@/components/ui";

export default function MaintenancePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center gap-8 px-6 py-12 text-center">
      <div className="fixed right-4 top-4 z-50">
        <ThemeToggle />
      </div>
      <div className="flex flex-col items-center gap-4">
        <svg
          viewBox="0 0 240 60"
          fill="none"
          aria-hidden="true"
          className="h-14 w-56 text-brand-accent"
        >
          <path
            d="M4 34H54L68 18L84 48L102 10L120 50L136 26L150 34H236"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <p className="text-sm font-semibold uppercase tracking-widest text-ink-muted">
          Scheduled Maintenance
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-ink-primary sm:text-4xl">
          We&apos;re performing digital surgery.
        </h1>
        <p className="max-w-md text-base text-ink-muted">
          BedWise is temporarily offline while we tune our capacity systems.
          Please check back shortly.
        </p>
      </div>

      <ImageSlot
        src="/images/pexels-timothy-huliselan-205951426-12081338.jpg"
        alt="Quiet hospital hallway placeholder during maintenance"
        credit="Pexels (see public/images/CREDITS.md)"
        className="w-full max-w-md"
      />
    </main>
  );
}
