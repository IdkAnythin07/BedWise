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
    const activity = await supabaseRepository.getActivity(auth.workspaceId);
    return NextResponse.json({ activity });
  } catch (err) {
    return mapApiErrorResponse(err);
  }
}
