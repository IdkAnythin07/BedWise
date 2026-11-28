import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { PulseLoading } from "@/components/layout";

export default function LoginPage() {
  return (
    <Suspense fallback={<PulseLoading />}>
      <LoginForm />
    </Suspense>
  );
}
