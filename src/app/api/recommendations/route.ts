import { NextResponse } from "next/server";
import { createDemoDataset } from "@/data/demo";
import type { Recommendation } from "@/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const patientId = searchParams.get("patientId");
  const { beds, patients } = createDemoDataset();

  if (patientId && !patients.some((p) => p.id === patientId)) {
    return NextResponse.json(
      { error: `Patient ${patientId} not found.` },
      { status: 404 },
    );
  }

  const recommendations: Recommendation[] = beds
    .filter((bed) => bed.status === "available")
    .slice(0, 5)
    .map((bed) => ({
      bedId: bed.id,
      patientId: patientId ?? "DP-1002",
      score: 75,
      suitable: true,
      reasons: [`Available in ${bed.departmentName}.`],
      warnings: [],
      factors: [],
    }));

  return NextResponse.json({ recommendations });
}
