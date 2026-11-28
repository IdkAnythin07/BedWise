import { NextResponse } from "next/server";
import { createDemoDataset } from "@/data/demo";

export async function GET() {
  const { patients } = createDemoDataset();
  return NextResponse.json({ patients });
}
