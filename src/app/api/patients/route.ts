import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseRepository } from "@/lib/data/supabase/repository";
import {
  mapApiErrorResponse,
  requireWorkspaceSession,
} from "@/lib/data/workspace-session";

const CreatePatientSchema = z.object({
  id: z.string().trim().min(1),
  ageGroup: z.string().min(1),
  priority: z.enum(["P1", "P2", "P3", "P4"]),
  preferredDepartmentId: z.string().min(1),
  isolation: z.enum(["none", "contact", "droplet", "airborne"]).default("none"),
  requiredCare: z
    .array(
      z.enum([
        "monitor",
        "oxygen",
        "ventilator",
        "negative_pressure",
        "bariatric",
      ]),
    )
    .default([]),
  clinicalSummary: z.string().default(""),
});

export async function GET() {
  const auth = await requireWorkspaceSession();
  if (!auth.ok) return auth.response;

  try {
    const patients = await supabaseRepository.getPatients(auth.workspaceId);
    return NextResponse.json({ patients });
  } catch (err) {
    return mapApiErrorResponse(err);
  }
}

export async function POST(request: Request) {
  const auth = await requireWorkspaceSession();
  if (!auth.ok) return auth.response;

  try {
    const body: unknown = await request.json();
    const parsed = CreatePatientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "id, ageGroup, priority, and preferredDepartmentId are required.",
        },
        { status: 400 },
      );
    }

    const patient = await supabaseRepository.addPatient(
      auth.workspaceId,
      parsed.data,
    );
    return NextResponse.json({ patient }, { status: 201 });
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
