import type { ReactNode } from "react";
import {
  AppFooter,
  AppSidebar,
  AppTopbar,
  DataFallbackBanner,
} from "@/components/layout";

export default function AppShellLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-surface-canvas lg:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-ink-on-primary focus:shadow-elevated"
      >
        Skip to main content
      </a>

      <AppSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopbar />
        <DataFallbackBanner />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8"
        >
          {children}
        </main>

        <AppFooter />
      </div>
    </div>
  );
}
