import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    { message: "Placeholder route for /api/allocations" },
    { status: 501 },
  );
}
