import { Suspense } from "react";
import { AllocateView } from "@/components/allocation";
import { PulseLoading } from "@/components/layout";

export default function AllocatePage() {
  return (
    <Suspense fallback={<PulseLoading />}>
      <AllocateView />
    </Suspense>
  );
}
