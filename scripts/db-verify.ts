import { createDemoDataset } from "../src/data/demo";
import { createSupabaseAdminClient } from "./supabase-client";

const TEMPLATE_WS = "template";

function diffIds(
  expectedIds: string[],
  actualIds: string[],
): { missing: string[]; extra: string[] } {
  const expectedSet = new Set(expectedIds);
  const actualSet = new Set(actualIds);
  const missing = expectedIds.filter((id) => !actualSet.has(id));
  const extra = actualIds.filter((id) => !expectedSet.has(id));
  return { missing, extra };
}

async function main(): Promise<void> {
  const supabase = createSupabaseAdminClient();
  const dataset = createDemoDataset();

  const tables: Array<{
    name: "departments" | "beds" | "patients" | "activity_events";
    expectedIds: string[];
  }> = [
    { name: "departments", expectedIds: dataset.departments.map((d) => d.id) },
    { name: "beds", expectedIds: dataset.beds.map((b) => b.id) },
    { name: "patients", expectedIds: dataset.patients.map((p) => p.id) },
    { name: "activity_events", expectedIds: dataset.activity.map((a) => a.id) },
  ];

  let hasMismatch = false;

  for (const table of tables) {
    const { data, error } = await supabase
      .from(table.name)
      .select("id")
      .eq("workspace_id", TEMPLATE_WS);

    if (error) {
      throw new Error(`Failed reading ${table.name}: ${error.message}`);
    }

    const actualIds = (data ?? []).map((row) => String(row.id));
    const { missing, extra } = diffIds(table.expectedIds, actualIds);

    const status =
      missing.length === 0 && extra.length === 0 && actualIds.length === table.expectedIds.length
        ? "OK"
        : "MISMATCH";

    console.log(
      `[db:verify] ${table.name}: expected=${table.expectedIds.length}, actual=${actualIds.length} [${status}]`,
    );

    if (missing.length > 0) {
      hasMismatch = true;
      console.error(`  Missing IDs (${missing.length}): ${missing.join(", ")}`);
    }
    if (extra.length > 0) {
      hasMismatch = true;
      console.error(`  Extra IDs (${extra.length}): ${extra.join(", ")}`);
    }
  }

  if (hasMismatch) {
    console.error("[db:verify] Verification failed: template workspace differs from src/data/demo.");
    process.exit(1);
  }

  console.log("[db:verify] All template tables match src/data/demo.");
}

main().catch((err) => {
  console.error("[db:verify] Error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
