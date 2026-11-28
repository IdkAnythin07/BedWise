import type { AuthProvider, SignInCredentials, SignInResult } from "./provider";

export const DEMO_CREDENTIALS = {
  email: "nurse@bedwise.demo",
  password: "bedwise-demo",
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Demo AuthProvider with non-production credentials.
 * Never handles real passwords or PII.
 */
export const demoAuthProvider: AuthProvider = {
  async signIn(credentials: SignInCredentials): Promise<SignInResult> {
    const email = credentials.email.trim().toLowerCase();
    const password = credentials.password;

    if (!EMAIL_PATTERN.test(email)) {
      return { ok: false, error: "Please enter a valid email address." };
    }
    if (!password) {
      return { ok: false, error: "Please enter the demo password." };
    }

    if (
      email !== DEMO_CREDENTIALS.email ||
      password !== DEMO_CREDENTIALS.password
    ) {
      return {
        ok: false,
        error: "Credentials did not match the demo account listed below.",
      };
    }

    return {
      ok: true,
      session: {
        email,
        role: "Charge Nurse",
        exp: Math.floor(Date.now() / 1000) + 60 * 60 * 8,
      },
    };
  },
};
