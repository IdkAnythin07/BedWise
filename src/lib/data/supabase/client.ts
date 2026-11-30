import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { RepositoryUnavailableError } from "../repository";

/**
 * Lazily construct a server-only Supabase admin client using the secret key.
 * Never instantiates at module import time so builds/tests pass without env vars.
 */
export function getSupabaseAdminClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL?.trim();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();

  if (
    !url ||
    url.includes("your-project-ref") ||
    !secretKey ||
    secretKey === "sb_secret_change-me" ||
    !secretKey.startsWith("sb_secret_")
  ) {
    throw new RepositoryUnavailableError(
      "supabase_not_configured",
      "Supabase server credentials are not configured.",
    );
  }

  return createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
