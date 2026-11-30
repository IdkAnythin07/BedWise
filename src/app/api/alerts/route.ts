import { NextResponse } from "next/server";
import { deriveOperationalAlerts } from "@/components/dashboard/derive-alerts";
import { supabaseRepository } from "@/lib/data/supabase/repository";
import {
  mapApiErrorResponse,
  requireWorkspaceSession,
} from "@/lib/data/workspace-session";
import type { Alert } from "@/types";

export async function GET() {
  const auth = await requireWorkspaceSession();
  if (!auth.ok) return auth.response;

  try {
    const [beds, patients] = await Promise.all([
      supabaseRepository.getBeds(auth.workspaceId),
      supabaseRepository.getPatients(auth.workspaceId),
    ]);

    const nowIso = new Date().toISOString();
    const derived = deriveOperationalAlerts(beds, patients, Date.now());
    const alerts: Alert[] = derived.map((item) => ({
      id: item.id,
      severity: item.severity,
      title: item.title,
      message: item.message,
      ...(item.departmentId ? { departmentId: item.departmentId } : {}),
      createdAt: nowIso,
      acknowledged: false,
    }));

    return NextResponse.json({ alerts });
  } catch (err) {
    return mapApiErrorResponse(err);
  }
}
