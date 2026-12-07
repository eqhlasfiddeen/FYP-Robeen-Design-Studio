"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import {
  BookingRecord,
  DEFAULT_HOURS,
  DURATION_OPTIONS,
  StaffHours,
  WEEKDAYS,
  formatMinutes,
  getBlockedList,
  getStaffHours,
  isDayOpenBySchedule
} from "@/lib/studio-data";

const STAFF_SIDEBAR = [
  { href: "/staff/dashboard", label: "Calendar & Bookings" },
  { href: "/staff/book", label: "Book for Client" },
  { href: "/staff/settings", label: "Availability & Hours" }
];

const MONTHS_SHORT: Record<number, string> = { 11: "Dec", 0: "Jan" };

export default function StaffBookPage() {
  const router = useRouter();
  const [staffHours, setStaffHours] = useState<StaffHours>(DEFAULT_HOURS);
  const [availableDates, setAvailableDates] = useState<string[]>([]);

  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [date, setDate] = useState("");
  const [duration, setDuration] = useState("1 hour");
  const [time, setTime] = useState("");
  const [status, setStatus] = useState<"Confirmed" | "Pending">("Confirmed");
  const [type, setType] = useState("Face-to-Face");
  const [location, setLocation] = useState("Robeen Design Studio, KL");
  const [customLocation, setCustomLocation] = useState("");
  const [platform, setPlatform] = useState("Google Meet");
  const [property, setProperty] = useState("House");
  const [houseType, setHouseType] = useState("Semi-Detached House");
  const [otherProperty, setOtherProperty] = useState("");
  const [budget, setBudget] = useState("RM 150,000 - RM 300,000");
  const [scope, setScope] = useState("");
  const [ideas, setIdeas] = useState("");

  useEffect(() => {
    const hours = getStaffHours();
    const blocked = new Set(getBlockedList());
    setStaffHours(hours);

    const dates: string[] = [];
    const ranges = [
      { year: 2026, month: 11, start: 7, end: 31 },
      { year: 2027, month: 0, start: 1, end: 31 }
    ];
    ranges.forEach((r) => {
      for (let d = r.start; d <= r.end; d++) {
        const dt = new Date(r.year, r.month, d);
        const key = `${r.year}-${r.month + 1}-${d}`;
        if (!blocked.has(key) && isDayOpenBySchedule(dt, hours.openDays)) {
          dates.push(`${WEEKDAYS[dt.getDay()]}, ${d} ${MONTHS_SHORT[r.month]} ${r.year}`);
        }
      }
    });
    setAvailableDates(dates);
    if (dates.length > 0) setDate(dates[0]);
  }, []);

  const maxMins =
    staffHours.allowedDurations === "both" ? 90 : Number(staffHours.allowedDurations || 180);
  const allowedDurations = DURATION_OPTIONS.filter((o) => o.mins <= maxMins);

  const durObj = DURATION_OPTIONS.find((o) => o.label === duration);
  const durMins = durObj ? durObj.mins : 60;
  const cutoff = staffHours.endMinutes + 60;
  const timeSlots: string[] = [];
  for (
    let t = staffHours.startMinutes;
    t <= staffHours.endMinutes && t + durMins <= cutoff;
    t += durMins
  ) {
    timeSlots.push(`${formatMinutes(t)} - ${formatMinutes(t + durMins)}`);
  }

  useEffect(() => {
    if (timeSlots.length > 0 && !timeSlots.includes(time)) {
      setTime(timeSlots[0]);
    }
  }, [duration, staffHours]);

  const isVirtual = type === "Virtual (Video Call)";
  const needsCustom =
    !isVirtual &&
    (location === "Client's Property / Site Visit" || location === "Other Meeting Point");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    let propertyLabel = property;
    if (propertyLabel === "House") propertyLabel = `House - ${houseType}`;
    if (propertyLabel === "Other") propertyLabel = otherProperty.trim() || "Other";

    const locationLabel = isVirtual
      ? `Online (${platform})`
      : needsCustom && customLocation.trim()
        ? `${location} - ${customLocation.trim()}`
        : location;

    const existing: BookingRecord[] = JSON.parse(
      localStorage.getItem("robeen_staff_bookings") || "[]"
    );
    const nextNum = 210 + existing.length;
    existing.unshift({
      id: `RDS-${nextNum}`,
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      clientEmail: clientEmail.trim(),
      date,
      duration,
      time: time || timeSlots[0] || "09:30 AM - 10:30 AM",
      type,
      location: locationLabel,
      property: propertyLabel,
      budget,
      scope: scope.trim(),
      ideas: ideas.trim(),
      status
    });
    localStorage.setItem("robeen_staff_bookings", JSON.stringify(existing));
    router.push("/staff/dashboard?created=1");
  }

  return (
    <RoleShell
      role="staff"
      routeLabel="/staff/book"
      sidebarTitle="Staff Menu"
      sidebarLinks={STAFF_SIDEBAR}
    >
      <p className="eyebrow">Manual Reservation</p>
      <h1 style={{ marginBottom: 8, fontSize: 36 }}>Book a Slot for Client</h1>
      <p style={{ color: "var(--ink-muted)", fontSize: 14, marginBottom: 24 }}>
        Create a consultation booking on behalf of a walk-in, phone, or WhatsApp client. Available
        dates and slots follow Studio Settings.
      </p>

      <form onSubmit={handleSubmit} className="panel">
        <p className="eyebrow">1. Client Information</p>
        <div className="grid-3" style={{ marginBottom: 8 }}>
          <div className="form-group">
            <label htmlFor="client_name">Client Full Name</label>
            <input
              id="client_name"
              type="text"
              placeholder="e.g., Nurul Iman"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="client_phone">Phone Number</label>
            <input
              id="client_phone"
              type="tel"
              placeholder="e.g., +60 12-987 6543"
              value={clientPhone}
              onChange={(e) => setClientPhone(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="client_email">Email Address</label>
            <input
              id="client_email"
              type="email"
              placeholder="e.g., nurul@example.com"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="divider"></div>

        <p className="eyebrow">2. Schedule &amp; Format</p>
        <div className="grid-2">
          <div className="form-group">
            <label htmlFor="sb_date">Consultation Date</label>
            <select id="sb_date" value={date} onChange={(e) => setDate(e.target.value)} required>
              {availableDates.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <p className="field-hint">Only open dates (excluding blocked dates) are listed.</p>
          </div>
          <div className="form-group">
            <label htmlFor="sb_duration">Session Duration</label>
            <select
              id="sb_duration"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              required
            >
              {allowedDurations.map((o) => (
                <option key={o.label} value={o.label}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label htmlFor="sb_time">Time Slot</label>
            <select id="sb_time" value={time} onChange={(e) => setTime(e.target.value)} required>
              {timeSlots.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="sb_status">Initial Booking Status</label>
            <select
              id="sb_status"
              value={status}
              onChange={(e) => setStatus(e.target.value as "Confirmed" | "Pending")}
              required
            >
              <option value="Confirmed">Confirmed (Direct Lock)</option>
              <option value="Pending">Pending Confirmation</option>
            </select>
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label htmlFor="sb_type">Consultation Type</label>
            <select id="sb_type" value={type} onChange={(e) => setType(e.target.value)} required>
              <option value="Face-to-Face">Face-to-Face</option>
              <option value="Virtual (Video Call)">Virtual (Video Call)</option>
            </select>
          </div>
          {!isVirtual ? (
            <div className="form-group">
              <label htmlFor="sb_location">Location</label>
              <select
                id="sb_location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              >
                <option value="Robeen Design Studio, KL">Robeen Design Studio, KL</option>
                <option value="Client's Property / Site Visit">
                  Client&apos;s Property / Site Visit
                </option>
                <option value="Other Meeting Point">Other Meeting Point</option>
              </select>
            </div>
          ) : (
            <div className="form-group">
              <label htmlFor="sb_platform">Preferred Platform</label>
              <select
                id="sb_platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
              >
                <option value="Google Meet">Google Meet</option>
                <option value="Zoom">Zoom</option>
              </select>
            </div>
          )}
        </div>

        {needsCustom && (
          <div className="form-group">
            <label htmlFor="sb_custom_location">Address / Meeting Point</label>
            <input
              id="sb_custom_location"
              type="text"
              placeholder="Enter client site address or meeting venue"
              value={customLocation}
              onChange={(e) => setCustomLocation(e.target.value)}
            />
          </div>
        )}

        <div className="divider"></div>

        <p className="eyebrow">3. Project Brief</p>
        <div className="grid-2">
          <div>
            <div className="form-group">
              <label htmlFor="sb_property">Property Type</label>
              <select
                id="sb_property"
                value={property}
                onChange={(e) => setProperty(e.target.value)}
                required
              >
                <option value="House">House</option>
                <option value="Boutique / Retail Space">Boutique / Retail Space</option>
                <option value="Office / Studio">Office / Studio</option>
                <option value="Other">Other</option>
              </select>
            </div>
            {property === "House" && (
              <div className="form-group">
                <label htmlFor="sb_house_type">Type of House</label>
                <select
                  id="sb_house_type"
                  value={houseType}
                  onChange={(e) => setHouseType(e.target.value)}
                >
                  <option value="Terrace / Link House">Terrace / Link House</option>
                  <option value="Semi-Detached House">Semi-Detached House</option>
                  <option value="Condominium / Residence">Condominium / Residence</option>
                  <option value="Bungalow / Detached">Bungalow / Detached</option>
                  <option value="Townhouse">Townhouse</option>
                  <option value="Cluster House">Cluster House</option>
                </select>
              </div>
            )}
            {property === "Other" && (
              <div className="form-group">
                <label htmlFor="sb_other_property">Specify Property Type</label>
                <input
                  id="sb_other_property"
                  type="text"
                  placeholder="e.g., Cafe, Gallery"
                  value={otherProperty}
                  onChange={(e) => setOtherProperty(e.target.value)}
                  required
                />
              </div>
            )}
          </div>
          <div className="form-group">
            <label htmlFor="sb_budget">Estimated Budget (RM)</label>
            <select
              id="sb_budget"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              required
            >
              <option value="Below RM 80,000">Below RM 80,000</option>
              <option value="RM 80,000 - RM 150,000">RM 80,000 - RM 150,000</option>
              <option value="RM 150,000 - RM 300,000">RM 150,000 - RM 300,000</option>
              <option value="RM 300,000 - RM 500,000">RM 300,000 - RM 500,000</option>
              <option value="Above RM 500,000">Above RM 500,000</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="sb_scope">Renovation Scope</label>
          <input
            id="sb_scope"
            type="text"
            placeholder="e.g., Living room, kitchen extension, custom cabinetry"
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="sb_ideas">Design Ideas &amp; Notes</label>
          <textarea
            id="sb_ideas"
            placeholder="Client preferences, reference notes, or special requests..."
            value={ideas}
            onChange={(e) => setIdeas(e.target.value)}
          />
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 22 }}>
          <Link href="/staff/dashboard" className="btn btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary">
            Create Client Booking &rarr;
          </button>
        </div>
      </form>
    </RoleShell>
  );
}
