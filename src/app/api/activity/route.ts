import { NextResponse } from "next/server";
import { createDemoDataset } from "@/data/demo";

export async function GET() {
  const { activity } = createDemoDataset();
  return NextResponse.json({ activity });
}
