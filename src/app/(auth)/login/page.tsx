import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { PulseLoading } from "@/components/layout";
import { ThemeToggle } from "@/components/ui";

export default function LoginPage() {
  return (
    <>
      <div className="fixed right-4 top-4 z-50">
        <ThemeToggle />
      </div>
      <Suspense fallback={<PulseLoading />}>
        <LoginForm />
      </Suspense>
    </>
  );
}
