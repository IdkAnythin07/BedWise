import { createSupabaseAdminClient } from "./supabase-client";

async function main(): Promise<void> {
  const supabase = createSupabaseAdminClient();
  let workspaceId: string | null = null;

  try {
    // 1. Create throwaway demo workspace
    const { data: wsData, error: wsErr } = await supabase.rpc("create_workspace");
    if (wsErr || typeof wsData !== "string") {
      throw new Error(`create_workspace failed: ${wsErr?.message ?? "no ID returned"}`);
    }
    workspaceId = wsData;
    console.log(`[db:smoke] Created throwaway workspace: ${workspaceId}`);

    // 2. Find an available bed and two pending patients
    const { data: availBeds, error: bedErr } = await supabase
      .from("beds")
      .select("id, code")
      .eq("workspace_id", workspaceId)
      .eq("status", "available")
      .limit(1);
    if (bedErr || !availBeds?.length) {
      throw new Error(`No available bed found in ${workspaceId}: ${bedErr?.message}`);
    }
    const bed = availBeds[0];

    const { data: pendingPatients, error: patErr } = await supabase
      .from("patients")
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("status", "pending")
      .limit(2);
    if (patErr || !pendingPatients || pendingPatients.length < 2) {
      throw new Error(`Need at least 2 pending patients in ${workspaceId}: ${patErr?.message}`);
    }
    const [patientA, patientB] = pendingPatients;

    // 3. Allocate bed to patient A
    const { error: allocErr } = await supabase.rpc("allocate_bed", {
      p_workspace_id: workspaceId,
      p_patient_id: patientA.id,
      p_bed_id: bed.id,
      p_confirmed_by: "Smoke Test",
      p_notes: "db:smoke allocation",
      p_recommendation_score: 90,
    });
    if (allocErr) {
      throw new Error(`First allocate_bed failed unexpectedly: ${allocErr.message}`);
    }
    console.log(`[db:smoke] Allocated ${bed.code} to ${patientA.id}.`);

    // 4. Confirm second allocation of same bed fails with bed_unavailable
    const { error: secondErr } = await supabase.rpc("allocate_bed", {
      p_workspace_id: workspaceId,
      p_patient_id: patientB.id,
      p_bed_id: bed.id,
      p_confirmed_by: "Smoke Test",
    });
    if (!secondErr || !secondErr.message.includes("bed_unavailable")) {
      throw new Error(
        `Expected second allocate_bed to fail with bed_unavailable, got: ${secondErr?.message ?? "no error"}`,
      );
    }
    console.log("[db:smoke] Confirmed second allocation failed with bed_unavailable.");

    // 5. Release the bed
    const { error: relErr } = await supabase.rpc("release_bed", {
      p_workspace_id: workspaceId,
      p_bed_id: bed.id,
      p_next_status: "available",
      p_actor: "Smoke Test",
    });
    if (relErr) {
      throw new Error(`release_bed failed: ${relErr.message}`);
    }
    console.log(`[db:smoke] Released ${bed.code}.`);

    // 6. Reset the workspace
    const { error: resetErr } = await supabase.rpc("reset_workspace", {
      p_workspace_id: workspaceId,
    });
    if (resetErr) {
      throw new Error(`reset_workspace failed: ${resetErr.message}`);
    }
    console.log(`[db:smoke] Reset workspace ${workspaceId}.`);
  } finally {
    // 7. Always delete the throwaway workspace
    if (workspaceId) {
      const { error: delErr } = await supabase
        .from("workspaces")
        .delete()
        .eq("id", workspaceId);
      if (delErr) {
        console.error(`[db:smoke] Warning: failed to delete ${workspaceId}: ${delErr.message}`);
      } else {
        console.log(`[db:smoke] Deleted throwaway workspace ${workspaceId}.`);
      }
    }
  }

  console.log("[db:smoke] All smoke checks passed.");
}

main().catch((err) => {
  console.error("[db:smoke] Error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
