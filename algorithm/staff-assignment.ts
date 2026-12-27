/**
 * ============================================================================
 * ROBEEN DESIGN STUDIO — MULTI-CRITERIA STAFF ASSIGNMENT OPTIMIZATION
 * ============================================================================
 *
 * Implements a real-time Two-Stage Constraint Filtering and Multi-Criteria
 * Weighted Scoring Algorithm for automated consultation staff assignment.
 *
 * Reference Framework (Chapter 2.4):
 *   Adapted from multi-objective appointment scheduling principles
 *   (Cambiaghi & Duma, 2026) into a deterministic, real-time O(N) heuristic
 *   suitable for interactive web-based SME consultation booking.
 *
 *   Stage 1 — Hard-Constraint Filtering:
 *     Excludes staff who are inactive, on approved leave/blocked date, or
 *     already assigned to an overlapping active consultation.
 *
 *   Stage 2 — Multi-Criteria Weighted Scoring:
 *     Ranks eligible staff using normalized criteria:
 *       S(s) = w1 * Specialty(s) + w2 * WorkloadBalance(s) + w3 * Proximity(s)
 *     and assigns argmax S(s) with a deterministic tie-breaker.
 */

import { getDailyMaxForDate, type BookingRecord, type StudioUser } from "@/lib/studio-data";

export interface StaffProfile {
  email: string;
  specialties: string[];
  supportedModes: ("Face-to-Face" | "Virtual (Video Call)")[];
  baseCoords: { lat: number; lng: number };
}

export interface AssignmentInput {
  date: string;
  dateKey?: string;
  time: string;
  consultationType: string;
  propertyType: string;
  locationCoords?: { lat: number; lng: number } | null;
  staffUsers: StudioUser[];
  existingBookings: BookingRecord[];
  staffLeaveIdsForDate?: string[];
  isDateBlocked?: boolean;
  maxDailyPerStaff?: number;
}

export interface StaffScoreBreakdown {
  staffId: string;
  staffName: string;
  staffEmail: string;
  specialtyScore: number;
  workloadScore: number;
  proximityScore: number;
  dailyBookingsCount: number;
  totalActiveBookingsCount: number;
  totalScore: number;
}

export interface AssignmentResult {
  assignedStaff: StudioUser | null;
  reason: string;
  candidatesEvaluated: number;
  eligibleCount: number;
  rankings: StaffScoreBreakdown[];
}

/**
 * Criteria weights (must sum to 1.0).
 */
export const ASSIGNMENT_WEIGHTS = {
  specialty: 0.45,
  workload: 0.35,
  proximity: 0.20
} as const;

const STUDIO_BASE_COORDS = { lat: 3.1066, lng: 101.6001 }; // Kelana Square, PJ

/**
 * Specialty profiles per studio staff member.
 * Any newly created staff account not listed here receives a general profile
 * so it can still participate fairly in automated assignment.
 */
export const STAFF_PROFILES: Record<string, StaffProfile> = {
  "hakim@robeenstudio.com": {
    email: "hakim@robeenstudio.com",
    specialties: [
      "Bungalow / Detached",
      "Semi-Detached House",
      "Terrace / Link House",
      "Cluster House",
      "House"
    ],
    supportedModes: ["Face-to-Face", "Virtual (Video Call)"],
    baseCoords: STUDIO_BASE_COORDS
  },
  "meilin@robeenstudio.com": {
    email: "meilin@robeenstudio.com",
    specialties: ["Boutique / Retail Space", "Office / Studio", "Other"],
    supportedModes: ["Face-to-Face", "Virtual (Video Call)"],
    baseCoords: STUDIO_BASE_COORDS
  },
  "rina@robeenstudio.com": {
    email: "rina@robeenstudio.com",
    specialties: [
      "Condominium / Apartment",
      "Condominium / Residence",
      "Terrace / Link House",
      "House"
    ],
    supportedModes: ["Face-to-Face", "Virtual (Video Call)"],
    baseCoords: STUDIO_BASE_COORDS
  }
};

function getStaffProfile(staff: StudioUser): StaffProfile {
  const key = staff.email.trim().toLowerCase();
  return (
    STAFF_PROFILES[key] || {
      email: key,
      specialties: ["House", "Boutique / Retail Space", "Office / Studio", "Other"],
      supportedModes: ["Face-to-Face", "Virtual (Video Call)"],
      baseCoords: STUDIO_BASE_COORDS
    }
  );
}

/**
 * Computes Haversine great-circle distance in kilometres between two lat/lng points.
 */
function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Normalizes specialty compatibility a_{o,r} into [0.2, 1.0]:
 * - 1.0: Exact specialty match for the client's property type
 * - 0.6: Category-level match (e.g., both residential "House")
 * - 0.2: Non-primary specialty (still eligible as fallback)
 */
function computeSpecialtyScore(profile: StaffProfile, propertyType: string): number {
  const prop = propertyType.trim().toLowerCase();
  if (!prop) return 0.6;

  const exactMatch = profile.specialties.some((s) => {
    const sl = s.toLowerCase();
    return prop === sl || prop.includes(sl) || sl.includes(prop);
  });
  if (exactMatch) return 1.0;

  const isResidentialClient =
    prop.includes("house") ||
    prop.includes("condominium") ||
    prop.includes("terrace") ||
    prop.includes("bungalow") ||
    prop.includes("semi-detached");
  const isResidentialStaff = profile.specialties.some((s) =>
    ["house", "condominium", "terrace", "bungalow", "semi-detached"].some((k) =>
      s.toLowerCase().includes(k)
    )
  );
  if (isResidentialClient && isResidentialStaff) return 0.6;

  return 0.2;
}

/**
 * Normalizes daily workload balance into (0, 1]:
 *   1 / (1 + dailyBookingsCount)
 * Staff with 0 bookings on that date score 1.0; 1 booking -> 0.5; 2 -> 0.33, etc.
 */
function computeWorkloadScore(dailyBookingsCount: number): number {
  return 1 / (1 + Math.max(0, dailyBookingsCount));
}

/**
 * Normalizes site-visit proximity / consultation mode suitability into [0.2, 1.0].
 * Virtual and in-studio sessions incur zero travel overhead (1.0).
 * Site visits with map coordinates scale inversely with distance up to 50 km.
 */
function computeProximityScore(
  profile: StaffProfile,
  consultationType: string,
  locationCoords?: { lat: number; lng: number } | null
): number {
  if (consultationType === "Virtual (Video Call)" || !locationCoords) {
    return 1.0;
  }
  const distanceKm = haversineKm(profile.baseCoords, locationCoords);
  return Math.max(0.2, Number((1 - distanceKm / 50).toFixed(4)));
}

/**
 * STAGE 1: HARD-CONSTRAINT FILTERING
 * Eliminates staff who are inactive, on leave/blocked, at daily capacity, or double-booked.
 */
export function filterEligibleStaff(input: AssignmentInput): StudioUser[] {
  if (input.isDateBlocked) return [];

  const leaveSet = new Set(input.staffLeaveIdsForDate || []);
  const activeBookings = input.existingBookings.filter(
    (b) => b.status !== "Cancelled"
  );
  const maxPerStaff =
    input.maxDailyPerStaff ?? getDailyMaxForDate(input.dateKey || input.date);

  return input.staffUsers.filter((staff) => {
    // HC1: Must be an active staff member
    if (staff.role !== "staff" || !staff.active) return false;

    // HC2: Must not be on leave for the requested date
    if (leaveSet.has(staff.id)) return false;

    // HC3: Must not have an overlapping active consultation at the same date & time
    const staffBookingsOnDate = activeBookings.filter(
      (b) =>
        b.date === input.date &&
        (b.assignedStaffId === staff.id ||
          (b.assignedStaffName &&
            b.assignedStaffName.toLowerCase() === staff.name.toLowerCase()))
    );
    const hasSlotConflict = staffBookingsOnDate.some((b) => b.time === input.time);
    if (hasSlotConflict) return false;

    // HC4: Must not exceed the per-staff daily appointment limit (e.g., 4/day, 3 on Friday)
    if (staffBookingsOnDate.length >= maxPerStaff) return false;

    return true;
  });
}

/**
 * Computes total and remaining studio capacity for a date based on per-staff daily limits.
 */
export function getStudioDailyCapacity(params: {
  date: string;
  dateKey?: string;
  staffUsers: StudioUser[];
  existingBookings: BookingRecord[];
  staffLeaveIdsForDate?: string[];
  isDateBlocked?: boolean;
}) {
  const maxPerStaff = getDailyMaxForDate(params.dateKey || params.date);
  if (params.isDateBlocked) {
    return {
      maxPerStaff,
      availableStaffCount: 0,
      totalCapacity: 0,
      remainingCapacity: 0,
      dailyLimitReached: true
    };
  }

  const leaveSet = new Set(params.staffLeaveIdsForDate || []);
  const activeBookings = params.existingBookings.filter(
    (b) => b.status !== "Cancelled" && b.date === params.date
  );
  const availableStaff = params.staffUsers.filter(
    (s) => s.role === "staff" && s.active && !leaveSet.has(s.id)
  );

  let remainingCapacity = 0;
  for (const staff of availableStaff) {
    const count = activeBookings.filter(
      (b) =>
        b.assignedStaffId === staff.id ||
        (b.assignedStaffName &&
          b.assignedStaffName.toLowerCase() === staff.name.toLowerCase())
    ).length;
    remainingCapacity += Math.max(0, maxPerStaff - count);
  }

  const totalCapacity = availableStaff.length * maxPerStaff;
  return {
    maxPerStaff,
    availableStaffCount: availableStaff.length,
    totalCapacity,
    remainingCapacity,
    dailyLimitReached: remainingCapacity === 0
  };
}

/**
 * STAGE 2: MULTI-CRITERIA WEIGHTED SCORING
 * Evaluates all eligible staff and sorts descending by total weighted score.
 */
export function scoreEligibleStaff(
  eligibleStaff: StudioUser[],
  input: AssignmentInput
): StaffScoreBreakdown[] {
  const activeBookings = input.existingBookings.filter(
    (b) => b.status !== "Cancelled"
  );

  const breakdowns = eligibleStaff.map((staff) => {
    const profile = getStaffProfile(staff);

    const staffBookings = activeBookings.filter(
      (b) =>
        b.assignedStaffId === staff.id ||
        (b.assignedStaffName &&
          b.assignedStaffName.toLowerCase() === staff.name.toLowerCase())
    );
    const dailyBookingsCount = staffBookings.filter(
      (b) => b.date === input.date
    ).length;
    const totalActiveBookingsCount = staffBookings.length;

    const specialtyScore = computeSpecialtyScore(profile, input.propertyType);
    const workloadScore = computeWorkloadScore(dailyBookingsCount);
    const proximityScore = computeProximityScore(
      profile,
      input.consultationType,
      input.locationCoords
    );

    const totalScore = Number(
      (
        ASSIGNMENT_WEIGHTS.specialty * specialtyScore +
        ASSIGNMENT_WEIGHTS.workload * workloadScore +
        ASSIGNMENT_WEIGHTS.proximity * proximityScore
      ).toFixed(4)
    );

    return {
      staffId: staff.id,
      staffName: staff.name,
      staffEmail: staff.email,
      specialtyScore,
      workloadScore,
      proximityScore,
      dailyBookingsCount,
      totalActiveBookingsCount,
      totalScore
    };
  });

  // Sort by highest totalScore; tie-break by fewer total active bookings, then name
  return breakdowns.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (a.totalActiveBookingsCount !== b.totalActiveBookingsCount) {
      return a.totalActiveBookingsCount - b.totalActiveBookingsCount;
    }
    return a.staffName.localeCompare(b.staffName);
  });
}

/**
 * ENTRY POINT: Runs Stage 1 + Stage 2 and returns the optimal staff assignment.
 */
export function assignOptimalStaff(input: AssignmentInput): AssignmentResult {
  const staffCandidates = input.staffUsers.filter((u) => u.role === "staff");
  const eligible = filterEligibleStaff(input);

  if (eligible.length === 0) {
    return {
      assignedStaff: null,
      reason: input.isDateBlocked
        ? "Selected date is blocked."
        : "No eligible staff available for the selected date and time slot.",
      candidatesEvaluated: staffCandidates.length,
      eligibleCount: 0,
      rankings: []
    };
  }

  const rankings = scoreEligibleStaff(eligible, input);
  const winner = rankings[0];
  const assignedStaff =
    eligible.find((s) => s.id === winner.staffId) || eligible[0];

  return {
    assignedStaff,
    reason: `Assigned ${assignedStaff.name} (score ${winner.totalScore}: specialty ${winner.specialtyScore}, workload ${winner.workloadScore}, proximity ${winner.proximityScore}).`,
    candidatesEvaluated: staffCandidates.length,
    eligibleCount: eligible.length,
    rankings
  };
}
