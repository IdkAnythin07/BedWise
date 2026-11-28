import { Suspense } from "react";
import { BedsView } from "@/components/beds";
import { PulseLoading } from "@/components/layout";

export default function BedsPage() {
  return (
    <Suspense fallback={<PulseLoading />}>
      <BedsView />
    </Suspense>
  );
}
