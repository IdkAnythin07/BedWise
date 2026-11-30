"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Menu, RotateCcw, User } from "lucide-react";
import { logoutAction } from "@/lib/auth/actions";
import {
  Badge,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  ThemeToggle,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  toast,
} from "@/components/ui";
import { dataProvider, useActiveDataSource } from "@/lib/data";
import { cn } from "@/lib/utils";
import { motionClasses } from "@/lib/motion";
import { BrandMark, PrimaryNavLinks } from "./app-sidebar";
import { TopbarSearch } from "./topbar-search";

/**
 * Top bar with mobile navigation drawer, UI-only search input,
 * persistent "Sample data" indicator, and accessible user menu.
 */
export function AppTopbar() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const { label: dataSourceLabel } = useActiveDataSource();
  const isSupabaseCopy = dataSourceLabel === "Supabase demo copy";

  async function handleResetDemo() {
    setResetting(true);
    try {
      await dataProvider.resetDemo?.();
      setResetDialogOpen(false);
      toast.success("Sample data reset.", {
        description: isSupabaseCopy
          ? "Restored your personal Supabase demo copy."
          : "Restored initial fictional demo dataset.",
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not reset demo data.",
      );
    } finally {
      setResetting(false);
    }
  }

  useEffect(() => {
    if (!userMenuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setUserMenuOpen(false);
      }
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [userMenuOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-surface-card/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 lg:hidden">
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                aria-label="Open navigation menu"
                className="px-2.5"
              >
                <Menu aria-hidden="true" className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="max-w-xs">
              <SheetHeader>
                <SheetTitle className="sr-only">Primary navigation</SheetTitle>
                <BrandMark />
              </SheetHeader>
              <nav aria-label="Mobile navigation" className="mt-6">
                <PrimaryNavLinks onNavigate={() => setMobileNavOpen(false)} />
              </nav>
            </SheetContent>
          </Sheet>
          <span className="text-base font-bold text-brand-primary sm:hidden">
            BedWise
          </span>
        </div>

        <div className="hidden flex-1 max-w-md sm:block">
          <TopbarSearch instanceId="desktop" />
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="inline-flex items-center gap-1 rounded-full border border-info-border bg-info-bg p-0.5 pr-1">
            <Badge variant="info" className="border-0 bg-transparent px-2.5 py-0.5">
              {dataSourceLabel}
            </Badge>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  disabled={resetting}
                  onClick={() => {
                    if (isSupabaseCopy) {
                      setResetDialogOpen(true);
                    } else {
                      void handleResetDemo();
                    }
                  }}
                  aria-label="Reset demo data"
                  className={cn(
                    "inline-flex min-h-11 sm:min-h-8 items-center gap-1 rounded-full bg-surface-card px-2.5 py-1 text-xs font-semibold text-info-ink shadow-soft hover:bg-surface-subtle cursor-pointer disabled:opacity-60",
                    motionClasses.interactive,
                  )}
                >
                  <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Reset demo data</span>
                </button>
              </TooltipTrigger>
              <TooltipContent>Reset demo data</TooltipContent>
            </Tooltip>
          </div>

          <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Reset your Supabase demo copy?</DialogTitle>
                <DialogDescription>
                  This resets only your personal visitor workspace back to the
                  initial sample dataset. Other visitors&apos; copies and the
                  template dataset are not affected.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                <Button
                  variant="primary"
                  loading={resetting}
                  onClick={() => void handleResetDemo()}
                >
                  Reset my copy
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <ThemeToggle />

          <div ref={menuContainerRef} className="relative">
            <button
              type="button"
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-xl border border-border-default bg-surface-card px-3 py-1.5 text-sm font-medium text-ink-primary hover:bg-surface-subtle cursor-pointer",
                motionClasses.interactive,
              )}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-tint text-brand-primary">
                <User aria-hidden="true" className="h-4 w-4" />
              </span>
              <span className="hidden sm:inline">Charge Nurse</span>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "h-4 w-4 text-ink-muted transition-transform duration-150 ease-out motion-reduce:transition-none",
                  userMenuOpen && "rotate-180",
                )}
              />
            </button>

            {userMenuOpen ? (
              <div
                role="menu"
                aria-label="User menu"
                className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-border-subtle bg-surface-raised p-2 shadow-elevated animate-bedwise-menu-enter motion-reduce:animate-none"
              >
                <div className="border-b border-border-subtle px-3 py-2.5">
                  <p className="text-sm font-semibold text-ink-primary">
                    Demo Staff Session
                  </p>
                  <p className="text-xs text-ink-muted">
                    Bed Coordinator · Sample data
                  </p>
                </div>
                <div className="pt-1.5">
                  <form action={logoutAction}>
                    <button
                      role="menuitem"
                      type="submit"
                      className={cn(
                        "flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary cursor-pointer",
                        motionClasses.interactive,
                      )}
                    >
                      <LogOut aria-hidden="true" className="h-4 w-4 text-brand-accent" />
                      <span>Time for a little bed rest.</span>
                    </button>
                  </form>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="border-t border-border-subtle px-4 py-2.5 sm:hidden">
        <TopbarSearch instanceId="mobile" />
      </div>
    </header>
  );
}
