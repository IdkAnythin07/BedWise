import { PulseLoading } from "@/components/layout";

export default function LoginLoading() {
  return <PulseLoading showSkeletonPreview={false} subtitle="Preparing staff sign-in" />;
}
