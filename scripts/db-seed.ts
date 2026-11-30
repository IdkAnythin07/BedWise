import { createDemoDataset } from "../src/data/demo";
import { createSupabaseAdminClient } from "./supabase-client";

const TEMPLATE_WS = "template";

async function main(): Promise<void> {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has("--dry-run");
  const reset = args.has("--reset");

  const dataset = createDemoDataset();

  console.log(
    `[db:seed] Mode: ${dryRun ? "DRY RUN" : "APPLY"}${reset ? " + RESET template" : ""}`,
  );
  console.log(
    `[db:seed] Source counts -> departments: ${dataset.departments.length}, beds: ${dataset.beds.length}, patients: ${dataset.patients.length}, activity_events: ${dataset.activity.length}`,
  );

  if (dryRun) {
    if (reset) {
      console.log(
        "[db:seed] Would delete existing rows where workspace_id = 'template' before upserting.",
      );
    }
    console.log(
      "[db:seed] Would upsert workspace 'template' and all demo rows in dependency order. No database writes performed.",
    );
    return;
  }

  const supabase = createSupabaseAdminClient();

  if (reset) {
    // Only touches template rows; demo session clones are left untouched.
    for (const table of [
      "activity_events",
      "allocations",
      "patients",
      "beds",
      "departments",
    ] as const) {
      const { error } = await supabase
        .from(table)
        .delete()
        .eq("workspace_id", TEMPLATE_WS);
      if (error) {
        throw new Error(`Failed resetting ${table}: ${error.message}`);
      }
    }
    console.log("[db:seed] Cleared existing 'template' child rows.");
  }

  const { error: wsError } = await supabase.from("workspaces").upsert(
    {
      id: TEMPLATE_WS,
      kind: "template",
      last_seen_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
  if (wsError) {
    throw new Error(`Failed upserting workspace: ${wsError.message}`);
  }

  const deptRows = dataset.departments.map((d) => ({
    workspace_id: TEMPLATE_WS,
    id: d.id,
    code: d.code,
    name: d.name,
    floor: d.floor,
    wing: d.wing,
  }));
  const { error: deptError } = await supabase
    .from("departments")
    .upsert(deptRows, { onConflict: "workspace_id,id" });
  if (deptError) {
    throw new Error(`Failed upserting departments: ${deptError.message}`);
  }

  const bedRows = dataset.beds.map((b) => ({
    workspace_id: TEMPLATE_WS,
    id: b.id,
    code: b.code,
    department_id: b.departmentId,
    department_name: b.departmentName,
    room: b.room,
    status: b.status,
    features: b.features,
    supports_isolation: b.supportsIsolation,
    assigned_patient_id: b.assignedPatientId ?? null,
    updated_at: b.updatedAt,
  }));
  const { error: bedError } = await supabase
    .from("beds")
    .upsert(bedRows, { onConflict: "workspace_id,id" });
  if (bedError) {
    throw new Error(`Failed upserting beds: ${bedError.message}`);
  }

  const patientRows = dataset.patients.map((p) => ({
    workspace_id: TEMPLATE_WS,
    id: p.id,
    age_group: p.ageGroup,
    priority: p.priority,
    preferred_department_id: p.preferredDepartmentId,
    isolation: p.isolation,
    required_care: p.requiredCare,
    status: p.status,
    assigned_bed_id: p.assignedBedId ?? null,
    waiting_since: p.waitingSince,
    clinical_summary: p.clinicalSummary,
  }));
  const { error: patientError } = await supabase
    .from("patients")
    .upsert(patientRows, { onConflict: "workspace_id,id" });
  if (patientError) {
    throw new Error(`Failed upserting patients: ${patientError.message}`);
  }

  const activityRows = dataset.activity.map((a) => ({
    workspace_id: TEMPLATE_WS,
    id: a.id,
    type: a.type,
    summary: a.summary,
    actor: a.actor,
    timestamp: a.timestamp,
    patient_id: a.patientId ?? null,
    bed_id: a.bedId ?? null,
    department_id: a.departmentId ?? null,
  }));
  const { error: activityError } = await supabase
    .from("activity_events")
    .upsert(activityRows, { onConflict: "workspace_id,id" });
  if (activityError) {
    throw new Error(`Failed upserting activity_events: ${activityError.message}`);
  }

  console.log("[db:seed] Template workspace seeded successfully.");
}

main().catch((err) => {
  console.error("[db:seed] Error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
