import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseRepository } from "@/lib/data/supabase/repository";
import {
  mapApiErrorResponse,
  requireWorkspaceSession,
} from "@/lib/data/workspace-session";

const ReleaseSchema = z.object({
  bedId: z.string().min(1),
  nextStatus: z.enum(["cleaning", "available"]).optional(),
  actor: z.string().max(80).optional(),
});

export async function GET() {
  const auth = await requireWorkspaceSession();
  if (!auth.ok) return auth.response;

  try {
    const [beds, departments] = await Promise.all([
      supabaseRepository.getBeds(auth.workspaceId),
      supabaseRepository.getDepartments(auth.workspaceId),
    ]);
    return NextResponse.json({ beds, departments });
  } catch (err) {
    return mapApiErrorResponse(err);
  }
}

export async function PATCH(request: Request) {
  const auth = await requireWorkspaceSession();
  if (!auth.ok) return auth.response;

  try {
    const body: unknown = await request.json();
    const parsed = ReleaseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "bedId is required." },
        { status: 400 },
      );
    }

    await supabaseRepository.release(auth.workspaceId, parsed.data);
    return NextResponse.json({
      ok: true,
      bedId: parsed.data.bedId,
      nextStatus: parsed.data.nextStatus ?? "cleaning",
      updatedAt: new Date().toISOString(),
    });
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
