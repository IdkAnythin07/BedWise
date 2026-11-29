import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { parseAdmissionNoteWithGemini } from "@/lib/ai/gemini";
import { ParseNoteRequestSchema } from "@/lib/ai/schemas";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const session = await verifySessionToken(
    cookieStore.get(SESSION_COOKIE_NAME)?.value,
  );
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = ParseNoteRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Admission note must be 10–2,000 characters.",
        },
        { status: 400 },
      );
    }

    const result = await parseAdmissionNoteWithGemini(parsed.data.note);
    return NextResponse.json(result);
  } catch (err) {
    console.warn(
      "[BedWise AI] Parse-note failed:",
      err instanceof Error ? err.message : "Unknown error",
    );
    return NextResponse.json(
      {
        error:
          "AI note extraction could not be completed. Please fill the fields manually.",
      },
      { status: 502 },
    );
  }
}
