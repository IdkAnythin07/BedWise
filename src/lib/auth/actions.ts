"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { demoAuthProvider } from "./demo-auth";
import { SESSION_COOKIE_NAME, signSessionToken } from "./session";

export interface LoginActionState {
  error?: string;
}

export async function loginAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const redirectTo = String(formData.get("redirectTo") ?? "/dashboard");

  const result = await demoAuthProvider.signIn({ email, password });
  if (!result.ok) {
    return { error: result.error };
  }

  const token = await signSessionToken(result.session.email, result.session.role);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 8,
  });

  const safeTarget =
    redirectTo.startsWith("/") && !redirectTo.startsWith("//")
      ? redirectTo
      : "/dashboard";
  redirect(safeTarget);
}

export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  redirect("/login?loggedOut=1");
}
