import "server-only";

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { AuthSession } from "@/lib/auth/provider";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "@/lib/auth/session";
import {
  BedUnavailableError,
  PatientExistsError,
  PatientNotPendingError,
  RepositoryUnavailableError,
} from "./repository";
import { supabaseRepository } from "./supabase/repository";
import { resolveWorkspaceForSession } from "./workspace-resolver";

export type WorkspaceResolution =
  | {
      ok: true;
      session: AuthSession;
      workspaceId: string;
    }
  | {
      ok: false;
      response: NextResponse;
    };

/**
 * Verify the signed session cookie, ensure its workspace exists (cloning from
 * 'template' if missing or expired), touch last_seen_at, and re-issue cookie if needed.
 */
export async function requireWorkspaceSession(): Promise<WorkspaceResolution> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  const resolved = await resolveWorkspaceForSession(session, (wsId) =>
    supabaseRepository.ensureWorkspace(wsId),
  );

  if (!resolved.ok) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: resolved.error,
          ...(resolved.code ? { code: resolved.code } : {}),
        },
        { status: resolved.status },
      ),
    };
  }

  if (resolved.reissued) {
    const nextToken = await signSessionToken(
      resolved.session.email,
      resolved.session.role,
      resolved.workspaceId,
    );
    cookieStore.set(SESSION_COOKIE_NAME, nextToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: SESSION_TTL_SECONDS,
    });
  }

  return {
    ok: true,
    session: resolved.session,
    workspaceId: resolved.workspaceId,
  };
}

export function mapApiErrorResponse(err: unknown): NextResponse {
  if (err instanceof BedUnavailableError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: 409 },
    );
  }
  if (err instanceof PatientNotPendingError || err instanceof PatientExistsError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: 409 },
    );
  }
  if (err instanceof RepositoryUnavailableError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: 503 },
    );
  }
  return NextResponse.json(
    { error: err instanceof Error ? err.message : "Internal server error." },
    { status: 500 },
  );
}
