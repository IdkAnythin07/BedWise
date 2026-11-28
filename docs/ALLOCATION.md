# BedWise Allocation Rules

> **Decision support only:** BedWise scores and explanations help hospital staff evaluate candidate beds quickly. Scores are **not** clinical decisions—staff must review all constraints, warnings, and patient context, and explicitly confirm every bed assignment. Nothing is ever auto-assigned.

## 1. Hard Constraints (Pass / Fail)

Before any bed is scored, it must pass three mandatory checks. A bed that fails any check is excluded, and the reason is recorded:

1. **Operational availability:** The bed cannot be `out_of_service` or `occupied`. Eligible statuses are `available` (ready now), `cleaning` (estimated ~25 min turnover), and `reserved` (estimated ~45 min, requires release confirmation).
2. **Isolation capability:** The bed must support the patient's required `IsolationType` (`none`, `contact`, `droplet`, or `airborne`). Airborne isolation requires a negative-pressure room.
3. **Required equipment:** Every capability in `patient.requiredCare` (e.g. `monitor`, `oxygen`, `ventilator`, `negative_pressure`, `bariatric`) must be present on the bed.

If **zero** beds pass all three checks, BedWise returns an explicit **NoMatch** result listing the blocking reasons and up to 3 nearest alternatives with missing requirements and soonest estimated turnaround time. It never forces a poor match.

## 2. Weighted Score (0–100)

Eligible beds are scored across five transparent factors configured in `src/lib/allocation/config.ts`:

| Factor | Max Points | How it works |
| --- | --- | --- |
| **Department match** | `30` | Full points when the bed is in the patient's preferred department; `0` otherwise (adds an out-of-department clinical sign-off warning). |
| **Care-requirement fit** | `25` | Full points once all required clinical equipment is verified present. |
| **Availability by urgency** | `25` | `available` beds earn `25` for all priorities. `cleaning` (~25 min) and `reserved` (~45 min) earn partial credit scaled by priority—`P1` Critical strongly prefers ready-now beds (`4` pts for cleaning), while `P4` Routine tolerates short turnover (`21` pts for cleaning). |
| **Resource conservation** | `10` | Deducts points if a bed has scarce capabilities (`negative_pressure`, `ventilator`, `bariatric`) that the patient does not need, keeping specialized rooms free for higher-acuity arrivals. |
| **Ward load balance** | `10` | Favours departments with lower current occupancy (`Math.round((1 - occupancyRatio) * 10)`). |

### Confidence Labels
- **80–100:** `Strong match`
- **60–79:** `Good match`
- **0–59:** `Needs review`

## 3. Patient Queue Ordering

Pending patients are ordered deterministically by:
1. Clinical priority (`P1` Critical → `P2` High → `P3` Standard → `P4` Routine)
2. Wait time (`waitingSince` ascending—longest waiting first)
3. Pseudonymous ID ascending (tie-breaker)
