import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { explainRecommendationWithGemini } from "@/lib/ai/gemini";
import { ExplainRequestSchema } from "@/lib/ai/schemas";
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
    const parsed = ExplainRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid explanation request payload." },
        { status: 400 },
      );
    }

    const result = await explainRecommendationWithGemini(parsed.data);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Unable to process explanation request." },
      { status: 400 },
    );
  }
}
