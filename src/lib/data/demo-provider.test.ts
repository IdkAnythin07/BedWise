import { beforeEach, describe, expect, it } from "vitest";
import { createDemoDataset } from "@/data/demo";
import { demoProvider } from "./demo-provider";

describe("demo dataset & demoProvider", () => {
  beforeEach(() => {
    demoProvider.resetDemo?.();
  });

  it("seeds 8 departments, 120 beds, 30 patients, alerts, and 15 activity events", () => {
    const seed = createDemoDataset();
    expect(seed.departments).toHaveLength(8);
    expect(seed.beds).toHaveLength(120);
    expect(seed.patients).toHaveLength(30);
    expect(seed.patients.filter((p) => p.status === "pending")).toHaveLength(10);
    expect(seed.alerts.length).toBeGreaterThanOrEqual(3);
    expect(seed.activity).toHaveLength(15);
  });

  it("includes required edge cases: ICU nearly full, no airborne free, and one unplaceable patient", () => {
    const seed = createDemoDataset();
    const icuBeds = seed.beds.filter((b) => b.departmentId === "icu");
    const icuAvailable = icuBeds.filter((b) => b.status === "available");
    expect(icuAvailable.length).toBeLessThanOrEqual(2);

    const freeAirborneBeds = seed.beds.filter(
      (b) => b.status === "available" && b.supportsIsolation.includes("airborne"),
    );
    expect(freeAirborneBeds).toHaveLength(0);

    const dp1001 = seed.patients.find((p) => p.id === "DP-1001");
    expect(dp1001?.isolation).toBe("airborne");
    expect(dp1001?.requiredCare).toContain("negative_pressure");
  });

  it("allocates, releases, and resets demo state cleanly", async () => {
    const beds = await demoProvider.getBeds();
    const availableBed = beds.find((b) => b.status === "available");
    expect(availableBed).toBeDefined();

    const allocation = await demoProvider.allocate({
      patientId: "DP-1002",
      bedId: availableBed!.id,
      confirmedBy: "Charge Nurse",
    });
    expect(allocation.patientId).toBe("DP-1002");

    const afterAllocBeds = await demoProvider.getBeds();
    expect(
      afterAllocBeds.find((b) => b.id === availableBed!.id)?.status,
    ).toBe("occupied");

    await demoProvider.release({ bedId: availableBed!.id });
    const afterReleaseBeds = await demoProvider.getBeds();
    expect(
      afterReleaseBeds.find((b) => b.id === availableBed!.id)?.status,
    ).toBe("cleaning");

    demoProvider.resetDemo?.();
    const afterResetBeds = await demoProvider.getBeds();
    expect(
      afterResetBeds.find((b) => b.id === availableBed!.id)?.status,
    ).toBe("available");
  });
});
