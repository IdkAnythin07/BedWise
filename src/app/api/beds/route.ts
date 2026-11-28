import { NextResponse } from "next/server";
import { createDemoDataset } from "@/data/demo";
import type { ReleaseInput } from "@/types";

export async function GET() {
  const { beds, departments } = createDemoDataset();
  return NextResponse.json({ beds, departments });
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as Partial<ReleaseInput>;
    if (!body.bedId) {
      return NextResponse.json(
        { error: "bedId is required." },
        { status: 400 },
      );
    }

    return NextResponse.json({
      ok: true,
      bedId: body.bedId,
      nextStatus: body.nextStatus ?? "cleaning",
      updatedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 },
    );
  }
}
