import { NextResponse } from "next/server";
import { createDemoDataset } from "@/data/demo";
import type { CreatePatientInput, Patient } from "@/types";

export async function GET() {
  const { patients } = createDemoDataset();
  return NextResponse.json({ patients });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<CreatePatientInput>;
    if (
      !body.id ||
      !body.priority ||
      !body.preferredDepartmentId ||
      !body.ageGroup
    ) {
      return NextResponse.json(
        { error: "id, ageGroup, priority, and preferredDepartmentId are required." },
        { status: 400 },
      );
    }

    const patient: Patient = {
      id: body.id.trim().toUpperCase(),
      ageGroup: body.ageGroup,
      priority: body.priority,
      preferredDepartmentId: body.preferredDepartmentId,
      isolation: body.isolation ?? "none",
      requiredCare: body.requiredCare ?? [],
      status: "pending",
      waitingSince: new Date().toISOString(),
      clinicalSummary: body.clinicalSummary ?? "",
    };

    return NextResponse.json({ patient }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 },
    );
  }
}
