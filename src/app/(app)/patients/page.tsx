import { Suspense } from "react";
import { PulseLoading } from "@/components/layout";
import { PatientsView } from "@/components/patients";

export default function PatientsPage() {
  return (
    <Suspense fallback={<PulseLoading />}>
      <PatientsView />
    </Suspense>
  );
}
