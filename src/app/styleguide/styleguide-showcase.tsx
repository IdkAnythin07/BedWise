"use client";

import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  EmptyState,
  ErrorState,
  ImageSlot,
  Input,
  ProgressBar,
  SearchInput,
  Select,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Skeleton,
  Spinner,
  SubmitButton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  toast,
} from "@/components/ui";
import { usePrefersReducedMotion } from "@/lib/motion";

const brandSwatches = [
  {
    name: "Primary / Text",
    hex: "#433878",
    bgClass: "bg-brand-primary text-ink-on-primary",
    note: "WCAG AAA on #FFFFFF & #FFE1FF",
  },
  {
    name: "Accent",
    hex: "#7E60BF",
    bgClass: "bg-brand-accent text-ink-on-primary",
    note: "Fills, icons & large text only",
  },
  {
    name: "Soft Highlight",
    hex: "#E4B1F0",
    bgClass: "bg-brand-highlight text-brand-primary",
    note: "Pair with #433878 text (AA)",
  },
  {
    name: "Page Tint",
    hex: "#FFE1FF",
    bgClass: "bg-brand-tint text-brand-primary border border-border-default",
    note: "Pair with #433878 text (AAA)",
  },
];

export function StyleguideShowcase() {
  const [searchValue, setSearchValue] = useState("");
  const [department, setDepartment] = useState("cardiology");
  const [checked, setChecked] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  function handleDemoSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      toast.success("You're in tip-top condition!", {
        description: "Sample form submission completed.",
      });
    }, 600);
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-10 rounded-2xl border border-border-subtle bg-brand-tint/55 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-ink-secondary">
              Dev-only Design System
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink-primary">
              BedWise Styleguide
            </h1>
            <p className="mt-2 max-w-2xl text-base text-ink-secondary">
              Calm, reassuring UI tokens and accessible primitives. Reduced
              motion preference:{" "}
              <span className="tabular-data font-semibold">
                {reducedMotion ? "reduced" : "standard"}
              </span>
              .
            </p>
          </div>
          <Badge variant="info">Sample data · Not for clinical use</Badge>
        </div>
      </header>

      <div className="flex flex-col gap-10">
        {/* 1. Tokens & Typography */}
        <section aria-labelledby="tokens-heading" className="flex flex-col gap-4">
          <h2 id="tokens-heading" className="text-2xl font-semibold text-ink-primary">
            1. Colour Tokens &amp; Typography
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {brandSwatches.map((swatch) => (
              <div
                key={swatch.hex}
                className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-card shadow-soft"
              >
                <div className={`flex h-24 items-end p-4 ${swatch.bgClass}`}>
                  <span className="tabular-data font-mono text-sm font-semibold">
                    {swatch.hex}
                  </span>
                </div>
                <div className="p-4">
                  <p className="font-semibold text-ink-primary">{swatch.name}</p>
                  <p className="mt-0.5 text-sm text-ink-muted">{swatch.note}</p>
                </div>
              </div>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Figtree + Tabular Data</CardTitle>
              <CardDescription>
                16px base body copy with tabular numerals for capacity metrics and
                pseudonymous IDs.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-surface-subtle p-4">
                <p className="text-sm text-ink-muted">Occupied beds</p>
                <p className="tabular-data mt-1 text-3xl font-bold text-ink-primary">
                  42 / 48
                </p>
              </div>
              <div className="rounded-xl bg-surface-subtle p-4">
                <p className="text-sm text-ink-muted">Patient ID</p>
                <p className="tabular-data mt-1 font-mono text-2xl font-semibold text-ink-secondary">
                  DP-1042
                </p>
              </div>
              <div className="rounded-xl bg-surface-subtle p-4">
                <p className="text-sm text-ink-muted">Turnaround</p>
                <p className="tabular-data mt-1 text-3xl font-bold text-ink-primary">
                  18 min
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 2. Badges */}
        <section aria-labelledby="badges-heading" className="flex flex-col gap-4">
          <h2 id="badges-heading" className="text-2xl font-semibold text-ink-primary">
            2. Badges (Always Icon + Text)
          </h2>
          <Card>
            <CardContent className="flex flex-col gap-5">
              <div>
                <p className="mb-2.5 text-sm font-medium text-ink-muted">
                  Bed &amp; System Status
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <Badge variant="available">Available</Badge>
                  <Badge variant="occupied">Occupied</Badge>
                  <Badge variant="cleaning">Cleaning</Badge>
                  <Badge variant="reserved">Reserved</Badge>
                  <Badge variant="warning">Delayed turnover</Badge>
                  <Badge variant="critical">Isolation required</Badge>
                  <Badge variant="success">Confirmed</Badge>
                  <Badge variant="info">Decision support</Badge>
                </div>
              </div>
              <div>
                <p className="mb-2.5 text-sm font-medium text-ink-muted">
                  Patient Priority
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <Badge variant="low">Low</Badge>
                  <Badge variant="medium">Standard</Badge>
                  <Badge variant="high">High</Badge>
                  <Badge variant="urgent">Urgent</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 3. Buttons */}
        <section aria-labelledby="buttons-heading" className="flex flex-col gap-4">
          <h2 id="buttons-heading" className="text-2xl font-semibold text-ink-primary">
            3. Buttons &amp; SubmitButton
          </h2>
          <Card>
            <CardContent className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary">Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Danger</Button>
                <Button variant="primary" disabled>
                  Disabled
                </Button>
                <Button variant="primary" loading>
                  Saving
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm" variant="outline">
                  Small (44px mobile)
                </Button>
                <Button size="md" variant="outline">
                  Medium
                </Button>
                <Button size="lg" variant="outline">
                  Large
                </Button>
                <form onSubmit={handleDemoSubmit}>
                  <SubmitButton loading={submitting} />
                </form>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 4. Form Controls */}
        <section aria-labelledby="forms-heading" className="flex flex-col gap-4">
          <h2 id="forms-heading" className="text-2xl font-semibold text-ink-primary">
            4. Form Controls
          </h2>
          <Card>
            <CardContent className="grid gap-6 md:grid-cols-2">
              <SearchInput
                label="Search beds or patients"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                onClear={() => setSearchValue("")}
              />
              <Input
                label="Pseudonymous patient ID"
                placeholder="DP-1042"
                hint="Use pseudonymous IDs only — never real names."
              />
              <Input
                label="Ward code (error state)"
                defaultValue="INVALID"
                error="Ward code must match an active unit."
              />
              <Select
                label="Department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                options={[
                  { value: "cardiology", label: "Cardiology" },
                  { value: "neurology", label: "Neurology" },
                  { value: "general", label: "General Medicine" },
                ]}
              />
              <Checkbox
                label="Require isolation-capable room"
                description="Filter recommendations to negative-pressure or single rooms."
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
              />
              <Checkbox
                label="Disabled preference"
                description="Locked when patient acuity requires telemetry."
                disabled
              />
            </CardContent>
          </Card>
        </section>

        {/* 5. Feedback, Progress & ImageSlot */}
        <section aria-labelledby="states-heading" className="flex flex-col gap-4">
          <h2 id="states-heading" className="text-2xl font-semibold text-ink-primary">
            5. Loading, Progress, Empty, Error &amp; ImageSlot
          </h2>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Loading &amp; Progress</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center gap-6">
                  <Spinner showLabel />
                  <Spinner size="lg" label="Loading bed capacity" />
                </div>
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                </div>
                <div className="flex flex-col gap-3">
                  <ProgressBar value={68} label="Ward occupancy" tone="brand" />
                  <ProgressBar value={92} label="ICU capacity" tone="warning" />
                </div>
              </CardContent>
            </Card>

            <ImageSlot
              src="/images/pexels-contact-me-923323219715-262056873-13176452.jpg"
              alt="Calm interior space for non-clinical empty states"
              credit="Pexels (see public/images/CREDITS.md)"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <EmptyState
              action={
                <Button variant="secondary" onClick={() => setSearchValue("")}>
                  Reset filters
                </Button>
              }
            />
            <ErrorState
              onRetry={() =>
                toast.info("Retrying...", {
                  description: "Refreshing sample bed availability.",
                })
              }
            />
          </div>
        </section>

        {/* 6. Radix Overlays, Tabs & Sonner Toasts */}
        <section aria-labelledby="overlays-heading" className="flex flex-col gap-4">
          <h2 id="overlays-heading" className="text-2xl font-semibold text-ink-primary">
            6. Radix Dialog, Sheet, Tabs, Tooltip &amp; Sonner
          </h2>
          <Card>
            <CardContent className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center gap-3">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="primary">Open Dialog</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Confirm bed assignment</DialogTitle>
                      <DialogDescription>
                        This will reserve Bed C-204 in Cardiology for DP-1042.
                        Staff confirmation is always required.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button variant="outline">Cancel</Button>
                      </DialogClose>
                      <DialogClose asChild>
                        <Button
                          variant="primary"
                          onClick={() =>
                            toast.success("You're in tip-top condition!")
                          }
                        >
                          Confirm reservation
                        </Button>
                      </DialogClose>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="secondary">Open Sheet</Button>
                  </SheetTrigger>
                  <SheetContent side="right">
                    <SheetHeader>
                      <SheetTitle>Recommendation rationale</SheetTitle>
                      <SheetDescription>
                        Plain-English explanation for why Bed C-204 is ranked
                        first for DP-1042.
                      </SheetDescription>
                    </SheetHeader>
                    <div className="mt-6 flex flex-col gap-3 text-base text-ink-primary">
                      <p className="rounded-xl bg-surface-subtle p-4">
                        Matches Cardiology telemetry and single-room preference.
                      </p>
                    </div>
                    <SheetFooter>
                      <SheetClose asChild>
                        <Button variant="outline">Close</Button>
                      </SheetClose>
                    </SheetFooter>
                  </SheetContent>
                </Sheet>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="outline">Hover / Focus Tooltip</Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    Keyboard-accessible Radix tooltip
                  </TooltipContent>
                </Tooltip>

                <Button
                  variant="ghost"
                  onClick={() =>
                    toast.success("You're in tip-top condition!", {
                      description: "Sonner toast announcement.",
                    })
                  }
                >
                  Trigger Toast
                </Button>
              </div>

              <Tabs defaultValue="all">
                <TabsList>
                  <TabsTrigger value="all">All beds</TabsTrigger>
                  <TabsTrigger value="available">Available</TabsTrigger>
                  <TabsTrigger value="cleaning">Cleaning</TabsTrigger>
                </TabsList>
                <TabsContent value="all">
                  <p className="text-base text-ink-muted">
                    Showing all sample beds across departments.
                  </p>
                </TabsContent>
                <TabsContent value="available">
                  <p className="text-base text-ink-muted">
                    Showing beds ready for immediate assignment.
                  </p>
                </TabsContent>
                <TabsContent value="cleaning">
                  <p className="text-base text-ink-muted">
                    Showing beds currently in housekeeping turnover.
                  </p>
                </TabsContent>
              </Tabs>
            </CardContent>
            <CardFooter>
              <span className="text-sm text-ink-muted">
                All interactive controls above support keyboard navigation and
                visible focus rings.
              </span>
            </CardFooter>
          </Card>
        </section>
      </div>
    </main>
  );
}
