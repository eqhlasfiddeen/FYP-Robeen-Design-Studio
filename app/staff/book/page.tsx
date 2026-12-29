"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import {
  ConsultationMapPicker,
  LatLng,
  STUDIO_COORDS
} from "@/components/ConsultationMapPicker";
import { getStudioDailyCapacity } from "@/algorithm/staff-assignment";
import {
  BookingRecord,
  DEFAULT_HOURS,
  DEFAULT_USERS,
  MAX_DAILY_APPOINTMENTS,
  MONTHS,
  SAMPLE_STAFF_APPOINTMENTS,
  STANDARD_SESSION_LABEL,
  STUDIO_CONTACT,
  StaffHours,
  StudioUser,
  TODAY_KEY,
  formatDateLabel,
  generateDailyConsultationSlots,
  getDailyMaxForDate,
  getLiveMonths,
  getRescheduledMap,
  getStaffHours,
  getTodayDateKey,
  getTodayDateLabel,
  isDayOpenBySchedule,
  isPastDate,
  isSlotPassedForToday,
  saveRescheduledRecord
} from "@/lib/studio-data";
import {
  autoAssignStaffForBooking,
  createAppointmentRecord,
  fetchAppointmentByRef,
  fetchAppointments,
  fetchBlockedDates,
  fetchStaffLeaveMap,
  fetchUsers,
  updateAppointmentFullRecord
} from "@/lib/supabase/db";

const STAFF_SIDEBAR = [
  { href: "/staff/dashboard", label: "Calendar & Bookings" },
  { href: "/staff/book", label: "Book for Client" },
  { href: "/staff/settings", label: "Availability & Hours" },
  { href: "/staff/profile", label: "Edit Profile" }
];

export default function StaffBookPage() {
  const router = useRouter();
  const [now, setNow] = useState<Date>(() => new Date());
  const [staffHours, setStaffHours] = useState<StaffHours>(DEFAULT_HOURS);
  const [blockedSet, setBlockedSet] = useState<Set<string>>(new Set(["2026-12-25", "2027-1-1"]));
  const [staffUsers, setStaffUsers] = useState<StudioUser[]>(DEFAULT_USERS);
  const [staffLeaveMap, setStaffLeaveMap] = useState<Record<string, string[]>>({});
  const [activeMonthIndex, setActiveMonthIndex] = useState(0);
  const [selectedKey, setSelectedKey] = useState("");

  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [date, setDate] = useState("");
  const [duration] = useState(STANDARD_SESSION_LABEL);
  const [time, setTime] = useState("");
  const [extraBookings, setExtraBookings] = useState<BookingRecord[]>([]);
  const [status, setStatus] = useState<"" | "Confirmed" | "Pending">("");
  const [type, setType] = useState("");
  const [location, setLocation] = useState("");
  const [customLocation, setCustomLocation] = useState("");
  const [locationCoords, setLocationCoords] = useState<LatLng | null>(null);
  const [property, setProperty] = useState("");
  const [houseType, setHouseType] = useState("");
  const [otherHouseType, setOtherHouseType] = useState("");
  const [otherProperty, setOtherProperty] = useState("");
  const [budgetAmount, setBudgetAmount] = useState(150000);
  const [scope, setScope] = useState("");
  const [ideas, setIdeas] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [previousSlotLabel, setPreviousSlotLabel] = useState("");

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setStaffHours(getStaffHours());
    void fetchBlockedDates().then(({ approved }) => setBlockedSet(new Set(approved)));
    void fetchUsers().then((list) => setStaffUsers(list));
    void fetchStaffLeaveMap().then((map) => setStaffLeaveMap(map));
    void fetchAppointments().then((dbList) => {
      if (dbList.length > 0) setExtraBookings(dbList);
    });

    const params = new URLSearchParams(window.location.search);
    const targetId = params.get("reschedule");
    if (!targetId) return;

    void fetchAppointmentByRef(targetId).then((dbRecord) => {
      let record: BookingRecord | undefined =
        dbRecord || SAMPLE_STAFF_APPOINTMENTS[targetId];
      if (!record && targetId === "RDS-209") {
        try {
          const raw209 = sessionStorage.getItem("robeen_new_booking");
          if (raw209) record = JSON.parse(raw209);
        } catch {}
      }
      if (!record) return;

      setRescheduleId(targetId);
      setPreviousSlotLabel(`${record.date} · ${record.time}`);
      setClientName(record.clientName || "");
      setClientPhone(record.clientPhone || "");
      setClientEmail(record.clientEmail || "");
      setStatus(
        record.status === "Confirmed" || record.status === "Pending" ? record.status : "Confirmed"
      );
      setType(record.type || "");

      if (record.type === "Virtual (Video Call)") {
        // Virtual consultation uses standard online meeting without platform selection
      } else if (
        record.location === STUDIO_CONTACT.shortLocation ||
        record.location === "Robeen Design Studio, KL"
      ) {
        setLocation(STUDIO_CONTACT.shortLocation);
        setLocationCoords(record.locationCoords || STUDIO_COORDS);
      } else if (record.location.startsWith("Client's Property / Site Visit")) {
        setLocation("Client's Property / Site Visit");
        setCustomLocation(record.location.replace(/^Client's Property \/ Site Visit\s*-\s*/, ""));
        setLocationCoords(record.locationCoords || null);
      } else if (record.location.startsWith("Other Meeting Point")) {
        setLocation("Other Meeting Point");
        setCustomLocation(record.location.replace(/^Other Meeting Point\s*-\s*/, ""));
        setLocationCoords(record.locationCoords || null);
      }

      if (record.property.startsWith("House - ")) {
        const parsedHouse = record.property.replace("House - ", "");
        const knownHouses = [
          "Terrace / Link House",
          "Semi-Detached House",
          "Condominium / Apartment",
          "Bungalow / Detached",
          "Cluster House"
        ];
        setProperty("House");
        if (knownHouses.includes(parsedHouse)) {
          setHouseType(parsedHouse);
        } else {
          setHouseType("Others");
          setOtherHouseType(parsedHouse);
        }
      } else if (
        record.property === "Boutique / Retail Space" ||
        record.property === "Office / Studio" ||
        record.property === "House"
      ) {
        setProperty(record.property);
      } else if (record.property) {
        setProperty("Other");
        setOtherProperty(record.property);
      }

      const matchNum = (record.budget || "").match(/[\d,]+/);
      if (matchNum) {
        const parsedNum = Number(matchNum[0].replace(/,/g, ""));
        if (!Number.isNaN(parsedNum) && parsedNum > 0) {
          const snapped = Math.min(
            1000000,
            Math.max(50000, Math.round(parsedNum / 50000) * 50000)
          );
          setBudgetAmount(snapped);
        }
      }
      setScope(record.scope || "");
      setIdeas(record.ideas || "");
    });
  }, []);

  const liveMonths = getLiveMonths(6, now);
  const todayKey = getTodayDateKey(now);
  const cfg = liveMonths[activeMonthIndex] || liveMonths[0];
  const firstDay = new Date(cfg.year, cfg.month, 1).getDay();
  const daysInMonth = new Date(cfg.year, cfg.month + 1, 0).getDate();
  const prevMonthDays = new Date(cfg.year, cfg.month, 0).getDate();

  const maxDaily = date ? getDailyMaxForDate(date) : MAX_DAILY_APPOINTMENTS;
  const isFriday = Boolean(date) && maxDaily < MAX_DAILY_APPOINTMENTS;
  const timeSlots = generateDailyConsultationSlots(staffHours, date)
    .filter((s) => !isSlotPassedForToday(selectedKey || date, s.label, now))
    .map((s) => s.label);

  const allDateBookings = [
    ...Object.values(SAMPLE_STAFF_APPOINTMENTS),
    ...extraBookings
  ].filter((b) => b.id !== rescheduleId);
  const capacity = date
    ? getStudioDailyCapacity({
        date,
        dateKey: selectedKey || undefined,
        staffUsers,
        existingBookings: allDateBookings,
        staffLeaveIdsForDate: selectedKey ? staffLeaveMap[selectedKey] || [] : [],
        isDateBlocked: selectedKey ? blockedSet.has(selectedKey) : false
      })
    : null;
  const dailyLimitReached = Boolean(capacity?.dailyLimitReached);

  useEffect(() => {
    if (time && !timeSlots.includes(time)) {
      setTime("");
    }
  }, [staffHours, time, timeSlots]);

  const isFaceToFace = type === "Face-to-Face";
  const isVirtual = type === "Virtual (Video Call)";
  const needsCustom =
    isFaceToFace &&
    (location === "Client's Property / Site Visit" || location === "Other Meeting Point");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!date) {
      setErrorMsg("Please select a Consultation Date from the calendar.");
      return;
    }
    if (dailyLimitReached) {
      setErrorMsg(
        `Daily limit reached (${maxDaily}/${maxDaily} appointments booked for ${date}). Please select another date.`
      );
      return;
    }
    if (needsCustom && !customLocation.trim()) {
      setErrorMsg("Please enter or pin an Address / Meeting Point.");
      return;
    }
    setErrorMsg("");

    let propertyLabel = property;
    if (propertyLabel === "House") {
      const resolvedHouse =
        houseType === "Others" ? otherHouseType.trim() || "Others" : houseType;
      propertyLabel = `House - ${resolvedHouse}`;
    }
    if (propertyLabel === "Other") propertyLabel = otherProperty.trim() || "Other";

    const locationLabel = isVirtual
      ? "Online (Video Call)"
      : needsCustom && customLocation.trim()
        ? `${location} - ${customLocation.trim()}`
        : location;

    const assignment = rescheduleId
      ? null
      : await autoAssignStaffForBooking({
          date,
          time,
          consultationType: type,
          propertyType: propertyLabel,
          locationCoords: isVirtual
            ? null
            : location === "Robeen Design Studio, KL"
              ? STUDIO_COORDS
              : locationCoords
        });

    const updatedFields = {
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      clientEmail: clientEmail.trim(),
      ...(assignment?.assignedStaff
        ? {
            assignedStaffId: assignment.assignedStaff.id,
            assignedStaffName: assignment.assignedStaff.name
          }
        : {}),
      date,
      duration,
      time,
      type,
      location: locationLabel,
      locationCoords: isVirtual
        ? null
        : location === "Robeen Design Studio, KL"
          ? STUDIO_COORDS
          : locationCoords,
      property: propertyLabel,
      budget: `RM ${budgetAmount.toLocaleString("en-MY")}`,
      scope: scope.trim(),
      ideas: ideas.trim(),
      status: status as "Confirmed" | "Pending"
    };

    if (rescheduleId) {
      await updateAppointmentFullRecord(rescheduleId, updatedFields);
      saveRescheduledRecord(rescheduleId, updatedFields);
      router.push(`/staff/appointments/${encodeURIComponent(rescheduleId)}?rescheduled=1`);
      return;
    }

    const created = await createAppointmentRecord({
      ...updatedFields,
      bookedByStaff: true
    });
    if (!created) {
      const existing: BookingRecord[] = JSON.parse(
        localStorage.getItem("robeen_staff_bookings") || "[]"
      );
      let maxStaffSeq = 2;
      existing.forEach((b) => {
        const m = /^RDS-STF-(\d+)$/.exec(b.id);
        if (m) maxStaffSeq = Math.max(maxStaffSeq, Number(m[1]));
      });
      existing.unshift({
        id: `RDS-STF-${String(maxStaffSeq + 1).padStart(3, "0")}`,
        ...updatedFields
      });
      localStorage.setItem("robeen_staff_bookings", JSON.stringify(existing));
    }
    router.push("/staff/dashboard?created=1");
  }

  return (
    <RoleShell
      role="staff"
      routeLabel="/staff/book"
      sidebarTitle="Staff Menu"
      sidebarLinks={STAFF_SIDEBAR}
    >
      {rescheduleId && (
        <div
          className="notice"
          style={{
            marginBottom: 18,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            borderColor: "var(--ochre)",
            background: "var(--ochre-soft)"
          }}
        >
          <div>
            <strong>Rescheduling Appointment #{rescheduleId}</strong>
            {clientName ? ` for ${clientName}` : ""}
            {previousSlotLabel ? ` · Current slot: ${previousSlotLabel}` : ""}
          </div>
          <Link
            href={`/staff/appointments/${encodeURIComponent(rescheduleId)}`}
            className="btn btn-secondary btn-sm"
          >
            &larr; Back to Appointment
          </Link>
        </div>
      )}

      <p className="eyebrow">{rescheduleId ? `Reschedule · #${rescheduleId}` : "Manual Reservation"}</p>
      <h1 style={{ marginBottom: 8, fontSize: 36 }}>
        {rescheduleId ? `Reschedule Appointment #${rescheduleId}` : "Book a Slot for Client"}
      </h1>
      <p style={{ color: "var(--ink-muted)", fontSize: 14, marginBottom: 24 }}>
        {rescheduleId
          ? "Client details are pre-filled from the selected appointment. Choose a new date, duration, and time slot below."
          : "Create a consultation booking on behalf of a walk-in, phone, or WhatsApp client. Available dates and slots follow Studio Settings."}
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
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                gap: 8,
                marginBottom: 6
              }}
            >
              <label style={{ marginBottom: 0 }}>Consultation Date</label>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: date ? 600 : 400,
                  color: date ? "var(--ink)" : "var(--ink-faint)"
                }}
              >
                {date || "Not selected"}
              </span>
            </div>

            <div
              style={{
                border: "1px solid var(--line)",
                borderRadius: 10,
                padding: "10px 12px",
                background: "var(--surface)"
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 8
                }}
              >
                <span style={{ fontSize: 13.5, fontWeight: 600 }}>{cfg.label}</span>
                <div className="ios-cal-controls" style={{ gap: 4 }}>
                  <button
                    type="button"
                    className="ios-cal-btn"
                    style={{ fontSize: 11.5, padding: "3px 8px" }}
                    onClick={() => {
                      const liveNow = new Date();
                      setNow(liveNow);
                      setActiveMonthIndex(0);
                      setSelectedKey(getTodayDateKey(liveNow));
                      setDate(getTodayDateLabel(liveNow));
                    }}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    className="ios-cal-btn"
                    style={{ padding: "3px 8px" }}
                    disabled={activeMonthIndex === 0}
                    onClick={() => setActiveMonthIndex((i) => Math.max(0, i - 1))}
                    aria-label="Previous month"
                  >
                    &lsaquo;
                  </button>
                  <button
                    type="button"
                    className="ios-cal-btn"
                    style={{ padding: "3px 8px" }}
                    disabled={activeMonthIndex === liveMonths.length - 1}
                    onClick={() => setActiveMonthIndex((i) => Math.min(liveMonths.length - 1, i + 1))}
                    aria-label="Next month"
                  >
                    &rsaquo;
                  </button>
                </div>
              </div>

              <div className="ios-cal-weekdays" style={{ marginBottom: 4 }}>
                <div className="cal-weekday weekend">S</div>
                <div className="cal-weekday">M</div>
                <div className="cal-weekday">T</div>
                <div className="cal-weekday">W</div>
                <div className="cal-weekday">T</div>
                <div className="cal-weekday">F</div>
                <div className="cal-weekday">S</div>
              </div>

              <div className="calendar-grid">
                {Array.from({ length: firstDay }).map((_, idx) => (
                  <div key={`prev-${idx}`} className="cal-cell is-disabled">
                    <button type="button" className="cal-day outside" disabled>
                      {prevMonthDays - firstDay + 1 + idx}
                    </button>
                  </div>
                ))}

                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const day = idx + 1;
                  const d = new Date(cfg.year, cfg.month, day);
                  const key = `${cfg.year}-${cfg.month + 1}-${day}`;
                  const isPast = isPastDate(cfg.year, cfg.month, day, now);
                  const isClosed =
                    blockedSet.has(key) || !isDayOpenBySchedule(d, staffHours.openDays);
                  const isDisabled = isPast || isClosed;
                  const isSelected = key === selectedKey && !isDisabled;
                  const isToday = key === todayKey;

                  return (
                    <div
                      key={key}
                      className={`cal-cell${isDisabled ? " is-disabled" : ""}${isSelected ? " is-selected" : ""}`}
                    >
                      <button
                        type="button"
                        disabled={isDisabled}
                        className={`cal-day${isDisabled ? " disabled" : ""}${isToday ? " today" : ""}${isSelected ? " selected" : ""}`}
                        onClick={() => {
                          setSelectedKey(key);
                          setDate(formatDateLabel(cfg.year, cfg.month, day));
                        }}
                      >
                        {day}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="field-hint">Only open dates (excluding blocked dates) are selectable.</p>
          </div>
          <div className="form-group">
            <label htmlFor="sb_daily_cap">Daily Staff Capacity</label>
            <input
              id="sb_daily_cap"
              type="text"
              readOnly
              value={
                date && capacity
                  ? `${capacity.totalCapacity - capacity.remainingCapacity} / ${capacity.totalCapacity} booked (${capacity.maxPerStaff}/staff${isFriday ? ", Friday limit" : ""})`
                  : `Max ${MAX_DAILY_APPOINTMENTS}/staff/day (3 on Fridays)`
              }
              style={{
                background: "var(--surface-alt)",
                color: dailyLimitReached ? "var(--crimson)" : "var(--ink-muted)",
                fontWeight: dailyLimitReached ? 600 : 400,
                cursor: "default"
              }}
            />
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label htmlFor="sb_time">Time Slot</label>
            <select
              id="sb_time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              disabled={!date || dailyLimitReached}
              required
            >
              <option value="" disabled>
                {!date
                  ? "Select date first..."
                  : dailyLimitReached
                    ? `Daily limit reached (${maxDaily}/${maxDaily})`
                    : "Select time slot..."}
              </option>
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
              onChange={(e) => setStatus(e.target.value as "" | "Confirmed" | "Pending")}
              required
            >
              <option value="" disabled>
                Select status...
              </option>
              <option value="Confirmed">Confirmed (Direct Lock)</option>
              <option value="Pending">Pending Confirmation</option>
            </select>
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label htmlFor="sb_type">Consultation Type</label>
            <select id="sb_type" value={type} onChange={(e) => setType(e.target.value)} required>
              <option value="" disabled>
                Select consultation type...
              </option>
              <option value="Face-to-Face">Face-to-Face</option>
              <option value="Virtual (Video Call)">Virtual (Video Call)</option>
            </select>
          </div>
          {isFaceToFace && (
            <div className="form-group">
              <label htmlFor="sb_location">Location</label>
              <select
                id="sb_location"
                value={location}
                onChange={(e) => {
                  const next = e.target.value;
                  setLocation(next);
                  if (next === STUDIO_CONTACT.shortLocation) {
                    setLocationCoords(STUDIO_COORDS);
                  } else {
                    setLocationCoords(null);
                  }
                }}
                required
              >
                <option value="" disabled>
                  Select location...
                </option>
                <option value={STUDIO_CONTACT.shortLocation}>
                  {STUDIO_CONTACT.shortLocation}
                </option>
                <option value="Client's Property / Site Visit">
                  Client&apos;s Property / Site Visit
                </option>
                <option value="Other Meeting Point">Other Meeting Point</option>
              </select>
            </div>
          )}
        </div>

        {isFaceToFace && location === STUDIO_CONTACT.shortLocation && (
          <ConsultationMapPicker
            mode="studio"
            address={location}
            coords={STUDIO_COORDS}
            onAddressChange={() => {}}
            onCoordsChange={() => {}}
          />
        )}

        {needsCustom && (
          <ConsultationMapPicker
            mode="custom"
            address={customLocation}
            coords={locationCoords}
            onAddressChange={setCustomLocation}
            onCoordsChange={setLocationCoords}
          />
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
                <option value="" disabled>
                  Select property type...
                </option>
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
                  required
                >
                  <option value="" disabled>
                    Select house type...
                  </option>
                  <option value="Terrace / Link House">Terrace / Link House</option>
                  <option value="Semi-Detached House">Semi-Detached House</option>
                  <option value="Condominium / Apartment">Condominium / Apartment</option>
                  <option value="Bungalow / Detached">Bungalow / Detached</option>
                  <option value="Cluster House">Cluster House</option>
                  <option value="Others">Others</option>
                </select>
              </div>
            )}
            {property === "House" && houseType === "Others" && (
              <div className="form-group">
                <label htmlFor="sb_other_house_type">Specify Type of House</label>
                <input
                  id="sb_other_house_type"
                  type="text"
                  placeholder="e.g., Penthouse, Duplex, Villa"
                  value={otherHouseType}
                  onChange={(e) => setOtherHouseType(e.target.value)}
                  required
                />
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
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                gap: 8,
                marginBottom: 6
              }}
            >
              <label htmlFor="sb_budget" style={{ marginBottom: 0 }}>
                Estimated Budget (RM)
              </label>
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontWeight: 700,
                  fontSize: 14,
                  color: "var(--accent)"
                }}
              >
                RM {budgetAmount.toLocaleString("en-MY")}
              </span>
            </div>
            <input
              id="sb_budget"
              type="range"
              min={50000}
              max={1000000}
              step={50000}
              value={budgetAmount}
              onChange={(e) => setBudgetAmount(Number(e.target.value))}
              style={{
                width: "100%",
                padding: 0,
                accentColor: "var(--accent)",
                cursor: "pointer"
              }}
            />
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 11.5,
                color: "var(--ink-faint)",
                marginTop: 4,
                fontFamily: "var(--font-mono)"
              }}
            >
              <span>RM 50k</span>
              <span>RM 500k</span>
              <span>RM 1M</span>
            </div>
            <p className="field-hint" style={{ marginTop: 6 }}>
              Slide in increments of RM 50,000.
            </p>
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

        {errorMsg && (
          <div
            className="notice notice-crimson"
            style={{ marginTop: 14, padding: "10px 12px", fontSize: 12.5 }}
          >
            {errorMsg}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 22 }}>
          <Link
            href={
              rescheduleId
                ? `/staff/appointments/${encodeURIComponent(rescheduleId)}`
                : "/staff/dashboard"
            }
            className="btn btn-secondary"
          >
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary">
            {rescheduleId ? "Save Rescheduled Slot →" : "Create Client Booking →"}
          </button>
        </div>
      </form>
    </RoleShell>
  );
}
