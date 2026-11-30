export interface AuthSession {
  email: string;
  role: string;
  exp: number;
  workspaceId?: string;
}

export interface SignInCredentials {
  email: string;
  password: string;
}

export type SignInResult =
  | { ok: true; session: AuthSession }
  | { ok: false; error: string };

/**
 * AuthProvider abstraction so demo cookie auth can be swapped for
 * SSO (OIDC/SAML or Auth.js) without changing routes or UI.
 */
export interface AuthProvider {
  signIn(credentials: SignInCredentials): Promise<SignInResult>;
}
