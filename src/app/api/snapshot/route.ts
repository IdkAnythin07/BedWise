import { NextResponse } from "next/server";
import { supabaseRepository } from "@/lib/data/supabase/repository";
import {
  mapApiErrorResponse,
  requireWorkspaceSession,
} from "@/lib/data/workspace-session";

export async function GET() {
  const auth = await requireWorkspaceSession();
  if (!auth.ok) return auth.response;

  try {
    const snapshot = await supabaseRepository.getSnapshot(auth.workspaceId);
    return NextResponse.json(snapshot);
  } catch (err) {
    return mapApiErrorResponse(err);
  }
}
