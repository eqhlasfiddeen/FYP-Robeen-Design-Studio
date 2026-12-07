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
  property: string;
  budget: string;
  scope: string;
  ideas: string;
  files?: AttachmentItem[];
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

export const MONTHS = [
  { year: 2026, month: 11, label: "December 2026", short: "Dec" },
  { year: 2027, month: 0, label: "January 2027", short: "Jan" }
];

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const TODAY_KEY = "2026-12-7";
export const DEFAULT_BLOCKED = ["2026-12-25", "2027-1-1"];

export const DEFAULT_HOURS: StaffHours = {
  openDays: "mon-sun",
  allowedDurations: "180",
  startMinutes: 570,
  endMinutes: 1020
};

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
  const shortMonth = MONTHS.find((m) => m.year === year && m.month === month)?.short || "";
  return `${WEEKDAYS[d.getDay()]}, ${day} ${shortMonth} ${year}`;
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
