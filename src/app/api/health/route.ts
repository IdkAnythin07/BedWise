import { connection, NextResponse } from "next/server";
import { supabaseRepository } from "@/lib/data/supabase/repository";

export async function GET() {
  await connection();
  const allowDemoFallback =
    process.env.ALLOW_DEMO_FALLBACK?.trim().toLowerCase() !== "false";

  const health = await supabaseRepository.checkHealth();

  return NextResponse.json(
    {
      ok: health.ok,
      supabaseReachable: health.ok,
      allowDemoFallback,
      ...(health.code ? { code: health.code } : {}),
    },
    {
      status: health.ok ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
