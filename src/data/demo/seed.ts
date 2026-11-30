import type {
  ActivityEvent,
  Alert,
  Bed,
  BedStatus,
  CareRequirement,
  Department,
  IsolationType,
  Patient,
} from "@/types";

export const DEMO_DEPARTMENTS: Department[] = [
  { id: "icu", code: "ICU", name: "Intensive Care Unit", floor: 3, wing: "A" },
  { id: "ccu", code: "CCU", name: "Cardiac Care Unit", floor: 3, wing: "B" },
  { id: "ed", code: "AAU", name: "Acute Assessment Unit", floor: 1, wing: "A" },
  { id: "neu", code: "NEU", name: "Neurology & Stroke", floor: 4, wing: "A" },
  { id: "med", code: "MED", name: "General Medicine", floor: 2, wing: "A" },
  { id: "resp", code: "RESP", name: "Respiratory Care", floor: 4, wing: "B" },
  { id: "surg", code: "SURG", name: "Surgical Recovery", floor: 2, wing: "B" },
  { id: "iso", code: "ISO", name: "Isolation & Infectious Care", floor: 5, wing: "A" },
];

interface DepartmentSpec {
  department: Department;
  count: number;
  baseFeatures: CareRequirement[];
}

const DEPARTMENT_SPECS: DepartmentSpec[] = [
  { department: DEMO_DEPARTMENTS[0], count: 22, baseFeatures: ["monitor", "oxygen", "ventilator"] },
  { department: DEMO_DEPARTMENTS[1], count: 14, baseFeatures: ["monitor", "oxygen"] },
  { department: DEMO_DEPARTMENTS[2], count: 18, baseFeatures: ["monitor", "oxygen"] },
  { department: DEMO_DEPARTMENTS[3], count: 14, baseFeatures: ["monitor", "oxygen"] },
  { department: DEMO_DEPARTMENTS[4], count: 20, baseFeatures: ["oxygen"] },
  { department: DEMO_DEPARTMENTS[5], count: 14, baseFeatures: ["monitor", "oxygen", "ventilator"] },
  { department: DEMO_DEPARTMENTS[6], count: 14, baseFeatures: ["monitor", "oxygen"] },
  { department: DEMO_DEPARTMENTS[7], count: 10, baseFeatures: ["monitor", "oxygen", "negative_pressure"] },
];

const BASE_ISO = "2026-11-30T09:30:00.000Z";

function minutesAgo(mins: number): string {
  return new Date(Date.parse(BASE_ISO) - mins * 60_000).toISOString();
}

function hashNum(seed: number, max: number): number {
  let x = seed ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x = x ^ (x >>> 16);
  return (x >>> 0) % max;
}

const EXTRA_ICU_FEATURES: CareRequirement[] = ["negative_pressure", "bariatric"];

function buildDemoBeds(): Bed[] {
  const beds: Bed[] = [];

  for (const spec of DEPARTMENT_SPECS) {
    const { department, count, baseFeatures } = spec;

    for (let i = 1; i <= count; i++) {
      const code = `${department.code}-${String(department.floor)}${String(i).padStart(2, "0")}`;
      const id = `bed-${code.toLowerCase()}`;
      const room = `${department.floor}${department.wing}-${String(Math.ceil(i / 2)).padStart(2, "0")}`;

      const features: CareRequirement[] = [...baseFeatures];
      if (i % 5 === 0 && !features.includes("bariatric")) {
        features.push("bariatric");
      }
      if (department.id === "icu" && i <= 3) {
        features.push("negative_pressure");
      }

      const hasNegativePressure = features.includes("negative_pressure");

      let status: BedStatus;

      if (department.id === "icu") {
        // Edge case: ICU nearly full (14 occupied, 1 cleaning, 1 available without airborne)
        if (i <= 14) status = "occupied";
        else if (i === 15) status = "cleaning";
        else if (i === 16) status = "available";
        else {
          // New beds (17-22): randomized statuses and features
          const statuses: BedStatus[] = [
            "available",
            "occupied",
            "cleaning",
            "reserved",
            "out_of_service",
          ];
          status = statuses[hashNum(i, statuses.length)];
          // Random extra features. negative_pressure is only added to out_of_service
          // beds: any operational bed with negative_pressure + ventilator would satisfy
          // DP-1001 (airborne + negative_pressure + ventilator) and break the edge case.
          const extraPool: CareRequirement[] =
            status === "out_of_service" ? EXTRA_ICU_FEATURES : ["bariatric"];
          const extraCount = hashNum(i, 3);
          for (let j = 0; j < extraCount; j++) {
            const extra = extraPool[hashNum(i * 13 + j, extraPool.length)];
            if (!features.includes(extra)) features.push(extra);
          }
          // Keep ICU availability capped (<= 2 available total) to preserve edge cases
          if (
            status === "available" &&
            beds.filter((b) => b.departmentId === "icu" && b.status === "available").length >= 2
          ) {
            status = "occupied";
          }
        }
      } else if (hasNegativePressure) {
        // Edge case: zero airborne-isolation (negative_pressure) beds free
        if (i % 4 === 0) status = "cleaning";
        else if (i === 9) status = "out_of_service";
        else status = "occupied";
      } else {
        const mod = i % 10;
        if (mod === 1 || mod === 4 || mod === 7) status = "available";
        else if (mod === 2 || mod === 5 || mod === 8 || mod === 0) status = "occupied";
        else if (mod === 3 || mod === 6) status = "cleaning";
        else status = "reserved";
      }

      // Recompute isolation support from final features (available ICU beds may
      // have had negative_pressure stripped to preserve edge cases)
      const supportsIsolation: IsolationType[] = features.includes("negative_pressure")
        ? ["none", "contact", "droplet", "airborne"]
        : i % 3 === 0
          ? ["none", "contact", "droplet"]
          : ["none", "contact"];

      beds.push({
        id,
        code,
        departmentId: department.id,
        departmentName: department.name,
        room,
        status,
        features,
        supportsIsolation,
        updatedAt: minutesAgo((i * 7) % 120),
      });
    }
  }

  return beds;
}

const PENDING_PATIENTS: Patient[] = [
  {
    // Edge case: no suitable bed (requires airborne + negative_pressure + ventilator)
    id: "DP-1001",
    ageGroup: "60–69",
    priority: "P1",
    preferredDepartmentId: "icu",
    isolation: "airborne",
    requiredCare: ["monitor", "oxygen", "ventilator", "negative_pressure"],
    status: "pending",
    waitingSince: minutesAgo(42),
    clinicalSummary: "Acute respiratory distress requiring negative-pressure ventilation.",
  },
  {
    id: "DP-1002",
    ageGroup: "70–79",
    priority: "P1",
    preferredDepartmentId: "ccu",
    isolation: "none",
    requiredCare: ["monitor", "oxygen"],
    status: "pending",
    waitingSince: minutesAgo(28),
    clinicalSummary: "Post-angiography observation with continuous telemetry.",
  },
  {
    id: "DP-1003",
    ageGroup: "50–59",
    priority: "P2",
    preferredDepartmentId: "neu",
    isolation: "contact",
    requiredCare: ["monitor", "oxygen"],
    status: "pending",
    waitingSince: minutesAgo(55),
    clinicalSummary: "TIA workup requiring neuro-observation and contact precautions.",
  },
  {
    id: "DP-1004",
    ageGroup: "40–49",
    priority: "P2",
    preferredDepartmentId: "resp",
    isolation: "droplet",
    requiredCare: ["monitor", "oxygen", "ventilator"],
    status: "pending",
    waitingSince: minutesAgo(36),
    clinicalSummary: "Exacerbation of COPD needing non-invasive ventilatory support.",
  },
  {
    id: "DP-1005",
    ageGroup: "60–69",
    priority: "P2",
    preferredDepartmentId: "surg",
    isolation: "none",
    requiredCare: ["monitor", "oxygen", "bariatric"],
    status: "pending",
    waitingSince: minutesAgo(64),
    clinicalSummary: "Post-operative recovery requiring bariatric-rated bed.",
  },
  {
    id: "DP-1006",
    ageGroup: "30–39",
    priority: "P3",
    preferredDepartmentId: "ed",
    isolation: "contact",
    requiredCare: ["monitor"],
    status: "pending",
    waitingSince: minutesAgo(75),
    clinicalSummary: "Acute abdominal pain awaiting short-stay observation.",
  },
  {
    id: "DP-1007",
    ageGroup: "80+",
    priority: "P3",
    preferredDepartmentId: "med",
    isolation: "none",
    requiredCare: ["oxygen"],
    status: "pending",
    waitingSince: minutesAgo(95),
    clinicalSummary: "Community-acquired pneumonia, stable on low-flow oxygen.",
  },
  {
    id: "DP-1008",
    ageGroup: "50–59",
    priority: "P3",
    preferredDepartmentId: "ccu",
    isolation: "none",
    requiredCare: ["monitor"],
    status: "pending",
    waitingSince: minutesAgo(110),
    clinicalSummary: "Atrial fibrillation rate-control monitoring.",
  },
  {
    id: "DP-1009",
    ageGroup: "20–29",
    priority: "P4",
    preferredDepartmentId: "med",
    isolation: "none",
    requiredCare: ["oxygen"],
    status: "pending",
    waitingSince: minutesAgo(135),
    clinicalSummary: "Routine hydration and overnight medical observation.",
  },
  {
    id: "DP-1010",
    ageGroup: "60–69",
    priority: "P4",
    preferredDepartmentId: "surg",
    isolation: "none",
    requiredCare: ["oxygen"],
    status: "pending",
    waitingSince: minutesAgo(150),
    clinicalSummary: "Scheduled step-down from recovery bay.",
  },
];

function buildAdmittedPatients(beds: Bed[]): Patient[] {
  const occupiedBeds = beds.filter((b) => b.status === "occupied").slice(0, 20);
  const ageGroups = ["30–39", "40–49", "50–59", "60–69", "70–79", "80+"];
  const priorities: Patient["priority"][] = ["P1", "P2", "P2", "P3", "P4"];

  return occupiedBeds.map((bed, idx) => {
    const patientId = `DP-${1011 + idx}`;
    bed.assignedPatientId = patientId;

    return {
      id: patientId,
      ageGroup: ageGroups[idx % ageGroups.length],
      priority: priorities[idx % priorities.length],
      preferredDepartmentId: bed.departmentId,
      isolation: bed.supportsIsolation.includes("airborne")
        ? "airborne"
        : bed.supportsIsolation.includes("droplet") && idx % 4 === 0
          ? "droplet"
          : "none",
      requiredCare: bed.features.slice(0, 2),
      status: "admitted",
      assignedBedId: bed.id,
      waitingSince: minutesAgo(240 + idx * 15),
      clinicalSummary: `Inpatient care in ${bed.departmentName}.`,
    };
  });
}

export interface DemoDataset {
  departments: Department[];
  beds: Bed[];
  patients: Patient[];
  alerts: Alert[];
  activity: ActivityEvent[];
}

export function createDemoDataset(): DemoDataset {
  const beds = buildDemoBeds();
  const admitted = buildAdmittedPatients(beds);
  const patients = [...PENDING_PATIENTS, ...admitted];

  const icuBeds = beds.filter((b) => b.departmentId === "icu");
  const icuOccupied = icuBeds.filter((b) => b.status === "occupied").length;
  const icuCleaning = icuBeds.filter((b) => b.status === "cleaning").length;
  const icuAvailable = icuBeds.filter((b) => b.status === "available").length;

  const alerts: Alert[] = [
    {
      id: "alert-icu-capacity",
      severity: "critical",
      title: "ICU capacity critically high",
      message: `${icuOccupied} of ${icuBeds.length} Intensive Care beds are occupied (${icuCleaning} cleaning, ${icuAvailable} available).`,
      departmentId: "icu",
      createdAt: minutesAgo(14),
      acknowledged: false,
    },
    {
      id: "alert-airborne-none",
      severity: "critical",
      title: "No airborne-isolation beds free",
      message:
        "All negative-pressure rooms across ICU and Isolation Care are occupied, cleaning, or out of service.",
      departmentId: "iso",
      createdAt: minutesAgo(22),
      acknowledged: false,
    },
    {
      id: "alert-cleaning-delay",
      severity: "warning",
      title: "Housekeeping turnover backlog",
      message: "3 beds in Acute Assessment have been in cleaning status for over 40 minutes.",
      departmentId: "ed",
      createdAt: minutesAgo(38),
      acknowledged: false,
    },
    {
      id: "alert-p1-queue",
      severity: "info",
      title: "High-priority queue active",
      message: "2 P1 Critical patients are awaiting verified bed placement.",
      createdAt: minutesAgo(45),
      acknowledged: true,
    },
  ];

  const activity: ActivityEvent[] = [
    {
      id: "act-01",
      type: "patient_queued",
      summary: "DP-1002 added to Cardiac Care queue (P1 Critical).",
      actor: "Triage Desk",
      timestamp: minutesAgo(28),
      patientId: "DP-1002",
      departmentId: "ccu",
    },
    {
      id: "act-02",
      type: "alert_triggered",
      summary: `ICU capacity alert raised (${icuOccupied}/${icuBeds.length} occupied).`,
      actor: "Capacity Monitor",
      timestamp: minutesAgo(14),
      departmentId: "icu",
    },
    {
      id: "act-03",
      type: "cleaning_completed",
      summary: "Bed MED-201 marked available after housekeeping.",
      actor: "Environmental Services",
      timestamp: minutesAgo(19),
      bedId: "bed-med-201",
      departmentId: "med",
    },
    {
      id: "act-04",
      type: "alert_triggered",
      summary: "Airborne-isolation availability dropped to 0.",
      actor: "Capacity Monitor",
      timestamp: minutesAgo(22),
      departmentId: "iso",
    },
    {
      id: "act-05",
      type: "allocation_confirmed",
      summary: "DP-1011 confirmed into ICU-301.",
      actor: "Charge Nurse",
      timestamp: minutesAgo(34),
      patientId: "DP-1011",
      bedId: "bed-icu-301",
      departmentId: "icu",
    },
    {
      id: "act-06",
      type: "patient_queued",
      summary: "DP-1004 added to Respiratory Care queue (P2).",
      actor: "Triage Desk",
      timestamp: minutesAgo(36),
      patientId: "DP-1004",
      departmentId: "resp",
    },
    {
      id: "act-07",
      type: "cleaning_started",
      summary: "Bed ICU-315 entered housekeeping turnover.",
      actor: "Bed Coordinator",
      timestamp: minutesAgo(40),
      bedId: "bed-icu-315",
      departmentId: "icu",
    },
    {
      id: "act-08",
      type: "patient_queued",
      summary: "DP-1001 flagged for airborne isolation (P1 Critical).",
      actor: "Triage Desk",
      timestamp: minutesAgo(42),
      patientId: "DP-1001",
      departmentId: "icu",
    },
    {
      id: "act-09",
      type: "bed_released",
      summary: "Bed AAU-103 released for cleaning.",
      actor: "Ward Nurse",
      timestamp: minutesAgo(49),
      bedId: "bed-aau-103",
      departmentId: "ed",
    },
    {
      id: "act-10",
      type: "allocation_confirmed",
      summary: "DP-1012 confirmed into ICU-302.",
      actor: "Charge Nurse",
      timestamp: minutesAgo(53),
      patientId: "DP-1012",
      bedId: "bed-icu-302",
      departmentId: "icu",
    },
    {
      id: "act-11",
      type: "patient_queued",
      summary: "DP-1003 added to Neurology queue (P2).",
      actor: "Triage Desk",
      timestamp: minutesAgo(55),
      patientId: "DP-1003",
      departmentId: "neu",
    },
    {
      id: "act-12",
      type: "cleaning_completed",
      summary: "Bed CCU-304 cleared and marked available.",
      actor: "Environmental Services",
      timestamp: minutesAgo(62),
      bedId: "bed-ccu-304",
      departmentId: "ccu",
    },
    {
      id: "act-13",
      type: "patient_queued",
      summary: "DP-1005 added to Surgical Recovery queue (P2).",
      actor: "Post-Op Bay",
      timestamp: minutesAgo(64),
      patientId: "DP-1005",
      departmentId: "surg",
    },
    {
      id: "act-14",
      type: "bed_released",
      summary: "Bed SURG-206 released after discharge.",
      actor: "Ward Nurse",
      timestamp: minutesAgo(71),
      bedId: "bed-surg-206",
      departmentId: "surg",
    },
    {
      id: "act-15",
      type: "allocation_confirmed",
      summary: "DP-1013 confirmed into ICU-303.",
      actor: "Charge Nurse",
      timestamp: minutesAgo(84),
      patientId: "DP-1013",
      bedId: "bed-icu-303",
      departmentId: "icu",
    },
  ];

  return {
    departments: DEMO_DEPARTMENTS,
    beds,
    patients,
    alerts,
    activity,
  };
}
