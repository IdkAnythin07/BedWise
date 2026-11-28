import { NextResponse } from "next/server";
import { createDemoDataset } from "@/data/demo";

export async function GET() {
  const { alerts } = createDemoDataset();
  return NextResponse.json({ alerts });
}
