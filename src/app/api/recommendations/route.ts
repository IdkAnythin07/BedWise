import { NextResponse } from "next/server";
import { recommendBeds } from "@/lib/allocation";
import { supabaseRepository } from "@/lib/data/supabase/repository";
import {
  mapApiErrorResponse,
  requireWorkspaceSession,
} from "@/lib/data/workspace-session";

export async function GET(request: Request) {
  const auth = await requireWorkspaceSession();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const patientId = searchParams.get("patientId") ?? "DP-1002";
    const topNParam = Number(searchParams.get("topN") ?? "5");
    const topN = Number.isFinite(topNParam) && topNParam > 0 ? topNParam : 5;

    const [beds, patients] = await Promise.all([
      supabaseRepository.getBeds(auth.workspaceId),
      supabaseRepository.getPatients(auth.workspaceId),
    ]);

    const patient = patients.find((p) => p.id === patientId);
    if (!patient) {
      return NextResponse.json(
        { error: `Patient ${patientId} not found.` },
        { status: 404 },
      );
    }

    const result = recommendBeds(patient, beds, topN);
    return NextResponse.json(result);
  } catch (err) {
    return mapApiErrorResponse(err);
  }
}
