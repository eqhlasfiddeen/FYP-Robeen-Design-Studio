export interface AttachmentItem {
  name: string;
  sizeKb: number | null;
  mime?: string;
  dataUrl: string | null;
}

export interface BookingRecord {
  id: string;
  clientName?: string;
  clientPhone?: string;
  clientEmail?: string;
  date: string;
  duration: string;
  time: string;
  type: string;
  location: string;
  locationCoords?: { lat: number; lng: number } | null;
  property: string;
  budget: string;
  scope: string;
  ideas: string;
  files?: AttachmentItem[];
  assignedStaffId?: string;
  assignedStaffName?: string;
  status: "Pending" | "Confirmed" | "Completed" | "Cancelled";
}

export interface PortfolioProject {
  id: string;
  meta: string;
  title: string;
  desc: string;
  photos: string[];
}

export interface StaffHours {
  openDays: "mon-sun" | "mon-sat" | "mon-fri";
  allowedDurations: string;
  startMinutes: number;
  endMinutes: number;
}

export interface StudioUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "staff" | "client";
  active: boolean;
}

export const STUDIO_CONTACT = {
  name: "Robeen Design Studio",
  shortLocation: "Robeen Design Studio, Kelana Square (PJ)",
  address:
    "C711, Block C, Level 7, Kelana Square, 17, Jalan SS 7/26, Ss 7, 47301 Petaling Jaya, Selangor",
  phone: "017-688 4144",
  phoneHref: "tel:+60176884144"
};

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

export const MONTH_SHORT_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec"
];

export function getLiveMonths(count = 6, baseDate = new Date()) {
  const startYear = baseDate.getFullYear();
  const startMonth = baseDate.getMonth();
  return Array.from({ length: count }, (_, idx) => {
    const d = new Date(startYear, startMonth + idx, 1);
    const y = d.getFullYear();
    const m = d.getMonth();
    return {
      year: y,
      month: m,
      label: `${MONTH_NAMES[m]} ${y}`,
      short: MONTH_SHORT_NAMES[m]
    };
  });
}

export function getTodayDateKey(now = new Date()): string {
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

export function isPastDate(
  year: number,
  month: number,
  day: number,
  now = new Date()
): boolean {
  const target = new Date(year, month, day);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return target.getTime() < todayStart.getTime();
}

export const MONTHS = getLiveMonths(6);

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const TODAY_KEY = getTodayDateKey();
export const DEFAULT_BLOCKED = ["2026-12-25", "2027-1-1"];

export const DEFAULT_HOURS: StaffHours = {
  openDays: "mon-sun",
  allowedDurations: "180",
  startMinutes: 540,
  endMinutes: 1020
};

export const MAX_DAILY_APPOINTMENTS = 4;
export const FRIDAY_MAX_APPOINTMENTS = 3;
export const STANDARD_SESSION_LABEL = "Standard Session";
export const STAFF_BOOKED_PREFIX = "RDS-STF-";

export function isStaffBookedId(id: string): boolean {
  return id.trim().toUpperCase().startsWith(STAFF_BOOKED_PREFIX);
}

export const DURATION_OPTIONS = [
  { label: "1 hour", mins: 60 },
  { label: "1 hour 30 minutes", mins: 90 },
  { label: "2 hours", mins: 120 },
  { label: "2 hours 30 minutes", mins: 150 },
  { label: "3 hours", mins: 180 }
];

export const DEFAULT_PROJECTS: PortfolioProject[] = [
  {
    id: "p1",
    meta: "SEMI-DETACHED · 2026",
    title: "Damansara Heights Residence",
    desc: "Full ground-floor reconfiguration, courtyard daylighting, and custom oak joinery.",
    photos: []
  },
  {
    id: "p2",
    meta: "BOUTIQUE / RETAIL · 2025",
    title: "Atelier Kohi, Bangsar",
    desc: "Minimalist retail fit-out with limewash plaster walls and monolithic stone counter.",
    photos: []
  },
  {
    id: "p3",
    meta: "CONDOMINIUM · 2025",
    title: "Mont Kiara Penthouse",
    desc: "Open-plan living spatial planning, fluted timber paneling, and warm ambient lighting.",
    photos: []
  }
];

export const DEFAULT_USERS: StudioUser[] = [
  { id: "u1", name: "Eqhlas Fiddeen", email: "admin@robeenstudio.com", role: "admin", active: true },
  { id: "u2", name: "Ar. Hakim Razak", email: "hakim@robeenstudio.com", role: "staff", active: true },
  { id: "u3", name: "Mei Lin Tan", email: "meilin@robeenstudio.com", role: "staff", active: true },
  { id: "u4", name: "Rina Sofea", email: "rina@robeenstudio.com", role: "staff", active: true },
  { id: "u5", name: "Aisyah Rahman", email: "aisyah.rahman@example.com", role: "client", active: true },
  { id: "u6", name: "Daniel Lim", email: "daniel.lim@example.com", role: "client", active: true }
];

export const SAMPLE_CLIENT_APPOINTMENTS: Record<string, BookingRecord> = {
  "RDS-204": {
    id: "RDS-204",
    date: "Fri, 11 Dec 2026",
    duration: "1 hour",
    time: "03:30 PM",
    type: "Face-to-Face",
    location: "Robeen Design Studio, KL",
    property: "Boutique / Retail Space",
    budget: "RM 150,000 - RM 300,000",
    scope: "Flagship showroom interior fit-out & display lighting",
    ideas: "Warm neutral retail interior with microcement flooring, recessed architectural track lighting, and a custom stone display counter.",
    status: "Confirmed",
    files: []
  },
  "RDS-178": {
    id: "RDS-178",
    date: "Thu, 12 Nov 2026",
    duration: "1 hour",
    time: "11:00 AM",
    type: "Face-to-Face",
    location: "Robeen Design Studio, KL",
    property: "Condominium / Residence",
    budget: "RM 80,000 - RM 150,000",
    scope: "Initial space planning & custom built-in wardrobe",
    ideas: "Maximize storage in master bedroom with floor-to-ceiling matte oak wardrobes and concealed handles.",
    status: "Completed",
    files: []
  },
  "RDS-151": {
    id: "RDS-151",
    date: "Mon, 19 Oct 2026",
    duration: "1 hour",
    time: "02:00 PM",
    type: "Virtual (Video Call)",
    location: "Online (Google Meet)",
    property: "Terrace / Link House",
    budget: "RM 80,000 - RM 150,000",
    scope: "Rear kitchen extension consultation",
    ideas: "Open wet kitchen layout with skylight roof and sliding glass partition.",
    status: "Cancelled",
    files: []
  }
};

export const STATUS_CLASS: Record<string, string> = {
  Pending: "status-pending",
  Confirmed: "status-confirmed",
  Completed: "status-completed",
  Cancelled: "status-cancelled"
};

export function getStaffHours(): StaffHours {
  if (typeof window === "undefined") return DEFAULT_HOURS;
  try {
    const raw = localStorage.getItem("robeen_staff_hours");
    return raw ? { ...DEFAULT_HOURS, ...JSON.parse(raw) } : DEFAULT_HOURS;
  } catch {
    return DEFAULT_HOURS;
  }
}

export function getBlockedList(): string[] {
  if (typeof window === "undefined") return [...DEFAULT_BLOCKED];
  try {
    const raw = localStorage.getItem("robeen_blocked_dates");
    return raw ? JSON.parse(raw) : [...DEFAULT_BLOCKED];
  } catch {
    return [...DEFAULT_BLOCKED];
  }
}

export function saveBlockedList(list: string[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("robeen_blocked_dates", JSON.stringify(list));
}

export function getPendingBlockedList(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("robeen_pending_blocked_dates");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function savePendingBlockedList(list: string[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("robeen_pending_blocked_dates", JSON.stringify(list));
}

export function isDayOpenBySchedule(dateObj: Date, openDays: StaffHours["openDays"]): boolean {
  const dow = dateObj.getDay();
  if (openDays === "mon-fri") return dow >= 1 && dow <= 5;
  if (openDays === "mon-sat") return dow >= 1 && dow <= 6;
  return true;
}

export function formatMinutes(mins: number): string {
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const ampm = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${ampm}`;
}

export function formatDateLabel(year: number, month: number, day: number): string {
  const d = new Date(year, month, day);
  const shortMonth = MONTH_SHORT_NAMES[month] || "";
  return `${WEEKDAYS[d.getDay()]}, ${day} ${shortMonth} ${year}`;
}

export function getTodayDateLabel(now = new Date()): string {
  return formatDateLabel(now.getFullYear(), now.getMonth(), now.getDate());
}

export function parseSlotStartMinutes(slotLabel: string): number {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(slotLabel.trim());
  if (!match) return 0;
  let hours = Number(match[1]);
  const mins = Number(match[2]);
  const ampm = match[3].toUpperCase();
  if (ampm === "PM" && hours !== 12) hours += 12;
  if (ampm === "AM" && hours === 12) hours = 0;
  return hours * 60 + mins;
}

export function isSlotPassedForToday(
  dateKeyOrLabel: string,
  slotLabel: string,
  now = new Date()
): boolean {
  const todayKey = getTodayDateKey(now);
  const todayLabel = getTodayDateLabel(now);
  if (dateKeyOrLabel !== todayKey && dateKeyOrLabel !== todayLabel) {
    return false;
  }
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return parseSlotStartMinutes(slotLabel) <= nowMinutes;
}

export function isAppointmentInPast(
  dateStr: string,
  timeStr: string,
  now = new Date()
): boolean {
  const combined = `${dateStr} ${timeStr}`.trim();
  const parsed = Date.parse(combined);
  if (!Number.isNaN(parsed)) {
    return parsed < now.getTime();
  }
  const dateOnly = Date.parse(dateStr);
  if (!Number.isNaN(dateOnly)) {
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return dateOnly < todayStart;
  }
  return false;
}

export function getPortfolioProjects(): PortfolioProject[] {
  if (typeof window === "undefined") return DEFAULT_PROJECTS;
  try {
    const raw = localStorage.getItem("robeen_portfolio");
    if (!raw) return DEFAULT_PROJECTS;
    const list = JSON.parse(raw);
    return Array.isArray(list)
      ? list.map((p) => ({
          ...p,
          photos: Array.isArray(p.photos) ? p.photos : p.photo ? [p.photo] : []
        }))
      : DEFAULT_PROJECTS;
  } catch {
    return DEFAULT_PROJECTS;
  }
}

export function getUsersList(): StudioUser[] {
  if (typeof window === "undefined") return DEFAULT_USERS;
  try {
    const raw = localStorage.getItem("robeen_users");
    return raw ? JSON.parse(raw) : [...DEFAULT_USERS];
  } catch {
    return [...DEFAULT_USERS];
  }
}

export const SAMPLE_STAFF_APPOINTMENTS: Record<string, BookingRecord> = {
  "RDS-209": {
    id: "RDS-209",
    clientName: "Aisyah Rahman",
    clientEmail: "aisyah.rahman@example.com",
    clientPhone: "+60 12-345 6789",
    date: "Tue, 8 Dec 2026",
    duration: "1 hour",
    time: "11:00 AM",
    type: "Face-to-Face",
    location: "Robeen Design Studio, KL",
    property: "House - Semi-Detached House",
    budget: "RM 150,000 - RM 300,000",
    scope: "Full ground floor reconfiguration, dry/wet kitchen, and master suite carpentry",
    ideas:
      "Warm minimalist palette with natural limewash walls, fluted oak cabinetry, and maximized natural daylight toward the courtyard. Looking for durable stone countertops suitable for heavy daily cooking.",
    files: [],
    status: "Pending"
  },
  "RDS-207": {
    id: "RDS-207",
    clientName: "Daniel Lim",
    clientEmail: "daniel.lim@example.com",
    clientPhone: "+60 17-890 1122",
    date: "Tue, 8 Dec 2026",
    duration: "1 hour",
    time: "02:00 PM",
    type: "Face-to-Face",
    location: "Robeen Design Studio, KL",
    property: "House - Condominium / Residence",
    budget: "RM 80,000 - RM 150,000",
    scope: "Condominium interior fit-out, built-in wardrobes, and acoustic study nook",
    ideas: "Clean contemporary layout with muted walnut accents and hidden storage.",
    files: [],
    status: "Confirmed"
  },
  "RDS-204": {
    id: "RDS-204",
    clientName: "Farah Nadia (Nadia Co.)",
    clientEmail: "farah@nadiaco.my",
    clientPhone: "+60 19-221 4400",
    date: "Fri, 11 Dec 2026",
    duration: "1 hour",
    time: "03:30 PM",
    type: "Face-to-Face",
    location: "Robeen Design Studio, KL",
    property: "Boutique / Retail Space",
    budget: "RM 150,000 - RM 300,000",
    scope: "Flagship showroom interior fit-out & display lighting",
    ideas:
      "Warm neutral retail interior with microcement flooring, recessed architectural track lighting, and a custom stone display counter.",
    files: [],
    status: "Confirmed"
  },
  "RDS-198": {
    id: "RDS-198",
    clientName: "Hafizuddin Ali",
    clientEmail: "hafiz.ali@example.com",
    clientPhone: "+60 13-774 9081",
    date: "Thu, 3 Dec 2026",
    duration: "1 hour",
    time: "09:30 AM",
    type: "Face-to-Face",
    location: "Robeen Design Studio, KL",
    property: "House - Terrace / Link House",
    budget: "RM 80,000 - RM 150,000",
    scope: "Kitchen extension and dining area reconfiguration",
    ideas: "Bright open-plan kitchen with terrazzo island and natural ventilation.",
    files: [],
    status: "Completed"
  },
  "RDS-STF-001": {
    id: "RDS-STF-001",
    clientName: "Nurul Izzah Kamal",
    clientEmail: "izzah.kamal@example.com",
    clientPhone: "+60 12-908 3341",
    assignedStaffId: "u2",
    assignedStaffName: "Ar. Hakim Razak",
    date: "Fri, 18 Dec 2026",
    duration: "1 hour",
    time: "11:00 AM",
    type: "Face-to-Face",
    location: STUDIO_CONTACT.shortLocation,
    property: "House - Bungalow / Detached",
    budget: "RM 350,000",
    scope: "Double-storey bungalow interior overhaul and courtyard landscaping",
    ideas: "Warm architectural timber louvers with natural stone feature wall and skylight stairwell.",
    files: [],
    status: "Confirmed"
  },
  "RDS-STF-002": {
    id: "RDS-STF-002",
    clientName: "Marcus Wong",
    clientEmail: "marcus.wong@example.com",
    clientPhone: "+60 16-445 7820",
    date: "Sat, 19 Dec 2026",
    duration: "1 hour",
    time: "02:00 PM",
    type: "Virtual (Video Call)",
    location: "Online (Google Meet)",
    property: "Office / Studio",
    budget: "RM 200,000",
    scope: "Creative agency studio workspace & acoustic meeting pods",
    ideas: "Modular workstations, warm indirect lighting, and glass-partitioned discussion suite.",
    files: [],
    status: "Pending"
  }
};

export function getRescheduledMap(): Record<string, Partial<BookingRecord>> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem("robeen_rescheduled_appointments");
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveRescheduledRecord(id: string, record: Partial<BookingRecord>): void {
  if (typeof window === "undefined") return;
  const current = getRescheduledMap();
  current[id] = { ...(current[id] || {}), ...record };
  localStorage.setItem("robeen_rescheduled_appointments", JSON.stringify(current));
}

export function isFridayDate(dateKeyOrLabel?: string): boolean {
  if (!dateKeyOrLabel) return false;
  const trimmed = dateKeyOrLabel.trim();
  if (/^Fri\b/i.test(trimmed)) return true;
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(trimmed)) {
    const [y, m, d] = trimmed.split("-").map(Number);
    return new Date(y, m - 1, d).getDay() === 5;
  }
  const parsed = new Date(trimmed);
  return !Number.isNaN(parsed.getTime()) && parsed.getDay() === 5;
}

export function getDailyMaxForDate(dateKeyOrLabel?: string): number {
  return isFridayDate(dateKeyOrLabel) ? FRIDAY_MAX_APPOINTMENTS : MAX_DAILY_APPOINTMENTS;
}

export function generateDailyConsultationSlots(
  hours: StaffHours,
  dateKeyOrLabel?: string
): { startMins: number; label: string }[] {
  const start = hours.startMinutes <= 570 ? 540 : hours.startMinutes;
  const end = hours.endMinutes;

  if (isFridayDate(dateKeyOrLabel)) {
    // Max 3 on-the-hour sessions on Friday, avoiding the Solat Jumaat window (12:30 PM - 2:30 PM)
    const candidates = [
      start, // 09:00 AM
      660, // 11:00 AM
      900 // 03:00 PM
    ];
    const uniqueSorted = Array.from(new Set(candidates))
      .filter((t) => t >= start && t <= end && (t < 750 || t >= 870))
      .sort((a, b) => a - b)
      .slice(0, FRIDAY_MAX_APPOINTMENTS);

    return uniqueSorted.map((t) => ({ startMins: t, label: formatMinutes(t) }));
  }

  // Standardized on-the-hour consultation slots (09:00 AM, 11:00 AM, 02:00 PM, 04:00 PM)
  const standardCandidates = [start, start + 120, start + 300, start + 420];
  return standardCandidates
    .filter((t) => t <= end)
    .slice(0, MAX_DAILY_APPOINTMENTS)
    .map((t) => ({ startMins: t, label: formatMinutes(t) }));
}
