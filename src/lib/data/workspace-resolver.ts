import type { AuthSession } from "@/lib/auth/provider";
import {
  RepositoryUnavailableError,
  type EnsureWorkspaceResult,
} from "./repository";

/**
 * Pure helper for resolving or provisioning a workspace for a verified session.
 */
export async function resolveWorkspaceForSession(
  session: AuthSession | null,
  ensureFn: (workspaceId?: string) => Promise<EnsureWorkspaceResult>,
): Promise<
  | { ok: true; session: AuthSession; workspaceId: string; reissued: boolean }
  | { ok: false; status: 401 | 503; code?: string; error: string }
> {
  if (!session) {
    return { ok: false, status: 401, error: "Unauthorized." };
  }

  try {
    const { workspaceId, created } = await ensureFn(session.workspaceId);
    const reissued = created || session.workspaceId !== workspaceId;
    return {
      ok: true,
      session: { ...session, workspaceId },
      workspaceId,
      reissued,
    };
  } catch (err) {
    if (err instanceof RepositoryUnavailableError) {
      return {
        ok: false,
        status: 503,
        code: err.code,
        error: err.message,
      };
    }
    return {
      ok: false,
      status: 503,
      code: "supabase_unreachable",
      error: "Database is temporarily unavailable.",
    };
  }
}
