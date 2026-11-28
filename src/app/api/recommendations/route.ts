import { NextResponse } from "next/server";
import { createDemoDataset } from "@/data/demo";
import { recommendBeds } from "@/lib/allocation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const patientId = searchParams.get("patientId") ?? "DP-1002";
  const topNParam = Number(searchParams.get("topN") ?? "5");
  const topN = Number.isFinite(topNParam) && topNParam > 0 ? topNParam : 5;

  const { beds, patients } = createDemoDataset();
  const patient = patients.find((p) => p.id === patientId);

  if (!patient) {
    return NextResponse.json(
      { error: `Patient ${patientId} not found.` },
      { status: 404 },
    );
  }

  const result = recommendBeds(patient, beds, topN);
  return NextResponse.json(result);
}
