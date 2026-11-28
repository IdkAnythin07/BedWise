import { NextResponse } from "next/server";
import { createDemoDataset } from "@/data/demo";
import type { AllocateInput, Allocation } from "@/types";

export async function GET() {
  return NextResponse.json({ allocations: [] as Allocation[] });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<AllocateInput>;
    if (!body.patientId || !body.bedId || !body.confirmedBy) {
      return NextResponse.json(
        { error: "patientId, bedId, and confirmedBy are required." },
        { status: 400 },
      );
    }

    const { beds } = createDemoDataset();
    const bed = beds.find((b) => b.id === body.bedId);
    if (!bed) {
      return NextResponse.json(
        { error: `Bed ${body.bedId} not found.` },
        { status: 404 },
      );
    }

    const allocation: Allocation = {
      id: `alloc-${Date.now()}`,
      patientId: body.patientId,
      bedId: body.bedId,
      departmentId: bed.departmentId,
      confirmedBy: body.confirmedBy,
      confirmedAt: new Date().toISOString(),
      notes: body.notes,
      recommendationScore: body.recommendationScore,
    };

    return NextResponse.json({ allocation }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 },
    );
  }
}
