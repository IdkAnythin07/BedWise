import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseRepository } from "@/lib/data/supabase/repository";
import {
  mapApiErrorResponse,
  requireWorkspaceSession,
} from "@/lib/data/workspace-session";

const AllocateSchema = z.object({
  patientId: z.string().min(1),
  bedId: z.string().min(1),
  confirmedBy: z.string().min(1),
  notes: z.string().max(500).optional(),
  recommendationScore: z.number().int().min(0).max(100).optional(),
});

export async function GET() {
  const auth = await requireWorkspaceSession();
  if (!auth.ok) return auth.response;

  try {
    const allocations = await supabaseRepository.getAllocations(
      auth.workspaceId,
    );
    return NextResponse.json({ allocations });
  } catch (err) {
    return mapApiErrorResponse(err);
  }
}

export async function POST(request: Request) {
  const auth = await requireWorkspaceSession();
  if (!auth.ok) return auth.response;

  try {
    const body: unknown = await request.json();
    const parsed = AllocateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "patientId, bedId, and confirmedBy are required." },
        { status: 400 },
      );
    }

    const allocation = await supabaseRepository.allocate(
      auth.workspaceId,
      parsed.data,
    );
    return NextResponse.json({ allocation }, { status: 201 });
  } catch (err) {
    if (err instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400 },
      );
    }
    return mapApiErrorResponse(err);
  }
}
