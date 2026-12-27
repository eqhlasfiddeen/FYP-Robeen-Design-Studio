# Multi-Criteria Staff Assignment Optimization Algorithm

Located in [`staff-assignment.ts`](./staff-assignment.ts), this module implements the real-time **Two-Stage Constraint Filtering and Multi-Criteria Weighted Scoring Algorithm** for **Robeen Design Studio**.

## 1. Purpose
When a client books a consultation for a chosen **date**, **time slot**, **consultation type**, and **property type**, the algorithm automatically selects the most suitable available designer/architect without requiring manual selection.

## 2. Two-Stage Algorithm

### Stage 1: Hard-Constraint Filtering (`filterEligibleStaff`)
Excludes any staff member $s$ who violates a hard constraint:
1. **HC1 (Active Role):** `s.role === "staff"` and `s.active === true`.
2. **HC2 (Availability / Leave):** `s.id` is not on leave for the requested date (`staff_leave`), and the date is not an approved studio-wide blocked date.
3. **HC3 (No Time Conflict):** `s` has no active (`Pending` or `Confirmed`) appointment at the same `date` and `time`.
4. **HC4 (Per-Staff Daily Limit):** `s` has fewer than `maxDailyPerStaff` active appointments on that date (4 per staff member normally, 3 on Fridays).

### Stage 2: Multi-Criteria Weighted Scoring (`scoreEligibleStaff`)
Each eligible staff member $s$ is scored across three normalized criteria in $[0, 1]$:

$$S(s) = w_1 \cdot \text{Specialty}(s) + w_2 \cdot \text{Workload}(s) + w_3 \cdot \text{Proximity}(s)$$

| Criterion | Weight | Formula / Logic |
| --- | --- | --- |
| **Specialty Match** | $w_1 = 0.45$ | `1.0` exact property specialty match, `0.6` category match, `0.2` fallback |
| **Daily Workload Balance** | $w_2 = 0.35$ | $\frac{1}{1 + \text{dailyBookings}(s)}$ (prefers staff with fewer bookings that day) |
| **Proximity / Mode** | $w_3 = 0.20$ | `1.0` for virtual/in-studio; $\max(0.2, 1 - \frac{d}{50})$ using Haversine distance $d$ (km) for site visits |

### Tie-Breaking & Complexity
- **Tie-breaker:** Lower `totalActiveBookingsCount`, then alphabetical `staffName`.
- **Time Complexity:** $O(N + B)$ where $N$ is the number of staff members and $B$ is the number of bookings—running in sub-millisecond time in the browser during booking submission.
