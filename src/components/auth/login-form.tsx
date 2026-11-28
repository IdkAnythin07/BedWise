"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, KeyRound } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ImageSlot,
  Input,
  SubmitButton,
} from "@/components/ui";
import { loginAction, type LoginActionState } from "@/lib/auth/actions";
import { DEMO_CREDENTIALS } from "@/lib/auth/demo-auth";

const INITIAL_STATE: LoginActionState = {};

export function LoginForm() {
  const searchParams = useSearchParams();
  const loggedOut = searchParams.get("loggedOut") === "1";
  const from = searchParams.get("from") ?? "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [clientError, setClientError] = useState<string | undefined>(undefined);
  const [state, formAction, isPending] = useActionState(
    loginAction,
    INITIAL_STATE,
  );

  function fillDemoCredentials() {
    setEmail(DEMO_CREDENTIALS.email);
    setPassword(DEMO_CREDENTIALS.password);
    setClientError(undefined);
  }

  function handleClientValidation(e: React.FormEvent<HTMLFormElement>) {
    if (!email.trim() || !password) {
      e.preventDefault();
      setClientError("Please enter both email and password.");
      return;
    }
    setClientError(undefined);
  }

  const errorMessage = clientError ?? state.error;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid w-full items-center gap-8 lg:grid-cols-2">
        <Card className="w-full">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="info">Sample data · Demo session</Badge>
            </div>
            <CardTitle className="mt-2 text-2xl sm:text-3xl">
              Welcome back, patient zero!
            </CardTitle>
            <CardDescription>
              Sign in with the demo staff account to review bed capacity and
              allocation suggestions.
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-5">
            {loggedOut ? (
              <div
                role="status"
                className="flex items-center gap-2.5 rounded-xl border border-success-border bg-success-bg px-4 py-3 text-sm font-medium text-success-ink"
              >
                <CheckCircle2 aria-hidden="true" className="h-4.5 w-4.5 shrink-0" />
                <span>You&apos;ve signed out. Time for a little bed rest.</span>
              </div>
            ) : null}

            {errorMessage ? (
              <div
                role="alert"
                className="rounded-xl border border-critical-border bg-critical-bg px-4 py-3 text-sm font-medium text-critical-ink"
              >
                {errorMessage}
              </div>
            ) : null}

            <form
              action={formAction}
              onSubmit={handleClientValidation}
              noValidate
              className="flex flex-col gap-4"
            >
              <input type="hidden" name="redirectTo" value={from} />

              <Input
                name="email"
                type="email"
                label="Staff email"
                autoComplete="username"
                placeholder={DEMO_CREDENTIALS.email}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (clientError) setClientError(undefined);
                }}
              />

              <Input
                name="password"
                type="password"
                label="Password"
                autoComplete="current-password"
                placeholder="Enter demo password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (clientError) setClientError(undefined);
                }}
              />

              <SubmitButton
                loading={isPending}
                loadingLabel="Signing in..."
                className="mt-1 w-full"
              />
            </form>

            <div className="flex flex-col gap-2.5 rounded-2xl border border-border-subtle bg-surface-subtle/70 p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-ink-secondary">
                  <KeyRound aria-hidden="true" className="h-4 w-4 text-brand-accent" />
                  Demo credentials
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={fillDemoCredentials}
                >
                  Fill credentials
                </Button>
              </div>
              <p className="font-mono text-xs text-ink-muted">
                Email: <strong className="text-ink-primary">{DEMO_CREDENTIALS.email}</strong>
                <br />
                Password: <strong className="text-ink-primary">{DEMO_CREDENTIALS.password}</strong>
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="hidden lg:block">
          <ImageSlot
            src="/images/pexels-shvetsa-4421486.jpg"
            alt="Calm clinical environment placeholder for staff sign-in"
            credit="Pexels (see public/images/CREDITS.md)"
            aspectClassName="aspect-[4/5]"
          />
        </div>
      </div>
    </main>
  );
}
