import { NextResponse } from "next/server";
import { supabaseRepository } from "@/lib/data/supabase/repository";
import {
  mapApiErrorResponse,
  requireWorkspaceSession,
} from "@/lib/data/workspace-session";

export async function POST() {
  const auth = await requireWorkspaceSession();
  if (!auth.ok) return auth.response;

  try {
    await supabaseRepository.resetWorkspace(auth.workspaceId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return mapApiErrorResponse(err);
  }
}
