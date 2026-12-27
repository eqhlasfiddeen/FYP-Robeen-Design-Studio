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
import { filterEligibleStaff, getStudioDailyCapacity } from "@/algorithm/staff-assignment";
import {
  BookingRecord,
  DEFAULT_HOURS,
  DEFAULT_USERS,
  MAX_DAILY_APPOINTMENTS,
  MONTHS,
  SAMPLE_CLIENT_APPOINTMENTS,
  STANDARD_SESSION_LABEL,
  STUDIO_CONTACT,
  StaffHours,
  StudioUser,
  TODAY_KEY,
  formatDateLabel,
  generateDailyConsultationSlots,
  getDailyMaxForDate,
  getLiveMonths,
  getStaffHours,
  getTodayDateKey,
  getTodayDateLabel,
  isDayOpenBySchedule,
  isPastDate,
  isSlotPassedForToday
} from "@/lib/studio-data";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  fetchAppointments,
  fetchBlockedDates,
  fetchStaffLeaveMap,
  fetchUsers,
  updateAppointmentFullRecord
} from "@/lib/supabase/db";

const BOOKED_SLOT_TIMES_BY_DATE: Record<string, string[]> = {
  "2026-12-8": ["12:00 PM"],
  "2026-12-11": ["11:00 AM"]
};

export default function BookPage() {
  const router = useRouter();
  const [now, setNow] = useState<Date>(() => new Date());
  const [activeMonthIndex, setActiveMonthIndex] = useState(0);
  const [selectedKey, setSelectedKey] = useState(() => getTodayDateKey());
  const [selectedDateLabel, setSelectedDateLabel] = useState(() => getTodayDateLabel());

  const [staffHours, setStaffHours] = useState<StaffHours>(DEFAULT_HOURS);
  const [blockedSet, setBlockedSet] = useState<Set<string>>(new Set(["2026-12-25", "2027-1-1"]));
  const [staffUsers, setStaffUsers] = useState<StudioUser[]>(DEFAULT_USERS);
  const [staffLeaveMap, setStaffLeaveMap] = useState<Record<string, string[]>>({});

  const [duration] = useState(STANDARD_SESSION_LABEL);
  const [extraBookings, setExtraBookings] = useState<BookingRecord[]>([]);
  const [selectedTime, setSelectedTime] = useState("");
  const [consultType, setConsultType] = useState("");
  const [consultLocation, setConsultLocation] = useState("");
  const [customLocation, setCustomLocation] = useState("");
  const [locationCoords, setLocationCoords] = useState<LatLng | null>(null);
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setStaffHours(getStaffHours());
    void fetchBlockedDates().then(({ approved }) => setBlockedSet(new Set(approved)));
    void fetchUsers().then((list) => setStaffUsers(list));
    void fetchStaffLeaveMap().then((map) => setStaffLeaveMap(map));

    const collected: BookingRecord[] = [];
    void fetchAppointments().then((dbList) => {
      if (dbList.length > 0) {
        setExtraBookings((prev) => {
          const seen = new Set(dbList.map((b) => b.id));
          return [...dbList, ...prev.filter((p) => !seen.has(p.id))];
        });
      }
    });
    try {
      const rawStaff = localStorage.getItem("robeen_staff_bookings");
      if (rawStaff) {
        const list = JSON.parse(rawStaff) as BookingRecord[];
        collected.push(...list);
      }
    } catch {}
    try {
      const rawNew = sessionStorage.getItem("robeen_new_booking");
      if (rawNew) {
        const parsed = JSON.parse(rawNew) as BookingRecord;
        const st =
          (sessionStorage.getItem("robeen_rds209_status") as BookingRecord["status"] | null) ||
          parsed.status;
        collected.push({ ...parsed, status: st });
      }
    } catch {}
    setExtraBookings(collected);

    const params = new URLSearchParams(window.location.search);
    const rId = params.get("reschedule");
    if (rId) {
      setRescheduleId(rId);
      let existing: Partial<BookingRecord> | null = null;
      if (rId === "RDS-209") {
        try {
          const raw = sessionStorage.getItem("robeen_new_booking");
          if (raw) existing = JSON.parse(raw);
        } catch {}
      } else if (SAMPLE_CLIENT_APPOINTMENTS[rId]) {
        existing = SAMPLE_CLIENT_APPOINTMENTS[rId];
        try {
          const overrides = JSON.parse(localStorage.getItem("robeen_client_overrides") || "{}");
          if (overrides[rId]) existing = { ...existing, ...overrides[rId] };
        } catch {}
      }

      if (existing) {
        if (existing.type) setConsultType(existing.type);
        if (existing.location) {
          if (existing.location.startsWith("Online")) {
            // Virtual consultation uses standard online meeting without platform selection
          } else if (existing.location.startsWith("Client's Property / Site Visit")) {
            setConsultLocation("Client's Property / Site Visit");
            const parts = existing.location.split(" - ");
            if (parts[1]) setCustomLocation(parts.slice(1).join(" - "));
          } else if (existing.location.startsWith("Other Meeting Point")) {
            setConsultLocation("Other Meeting Point");
            const parts = existing.location.split(" - ");
            if (parts[1]) setCustomLocation(parts.slice(1).join(" - "));
          } else {
            setConsultLocation(STUDIO_CONTACT.shortLocation);
          }
        }
      }
    }
  }, []);

  const isFaceToFace = consultType === "Face-to-Face";
  const isVirtual = consultType === "Virtual (Video Call)";
  const needsCustomAddress =
    isFaceToFace &&
    (consultLocation === "Client's Property / Site Visit" ||
      consultLocation === "Other Meeting Point");

  let locationSummary = "Not selected";
  if (isVirtual) {
    locationSummary = "Online (Video Call)";
  } else if (isFaceToFace && consultLocation) {
    locationSummary =
      needsCustomAddress && customLocation.trim()
        ? `${consultLocation} - ${customLocation.trim()}`
        : consultLocation;
  }

  function persistSelection(dateText = selectedDateLabel, durText = duration, timeText = selectedTime) {
    sessionStorage.setItem("robeen_date", dateText);
    sessionStorage.setItem("robeen_duration", durText);
    sessionStorage.setItem("robeen_time", timeText || "Not selected");
    sessionStorage.setItem("robeen_type", consultType || "Not selected");
    sessionStorage.setItem("robeen_location", locationSummary);
    const coordsToSave =
      isFaceToFace && consultLocation === STUDIO_CONTACT.shortLocation
        ? STUDIO_COORDS
        : isFaceToFace && needsCustomAddress
          ? locationCoords
          : null;
    if (coordsToSave) {
      sessionStorage.setItem("robeen_location_coords", JSON.stringify(coordsToSave));
    } else {
      sessionStorage.removeItem("robeen_location_coords");
    }
  }

  const liveMonths = getLiveMonths(6, now);
  const todayKey = getTodayDateKey(now);
  const cfg = liveMonths[activeMonthIndex] || liveMonths[0];
  const firstDay = new Date(cfg.year, cfg.month, 1).getDay();
  const daysInMonth = new Date(cfg.year, cfg.month + 1, 0).getDate();
  const prevMonthDays = new Date(cfg.year, cfg.month, 0).getDate();

  const maxDaily = getDailyMaxForDate(selectedKey);
  const isFriday = maxDaily < MAX_DAILY_APPOINTMENTS;
  const dailySlots = generateDailyConsultationSlots(staffHours, selectedKey).filter(
    (slot) => !isSlotPassedForToday(selectedKey, slot.label, now)
  );
  const sampleBookedTimes = isSupabaseConfigured()
    ? []
    : BOOKED_SLOT_TIMES_BY_DATE[selectedKey] || [];
  const activeBookingsForCalendar = extraBookings.filter((b) => b.id !== rescheduleId);
  const capacity = getStudioDailyCapacity({
    date: selectedDateLabel,
    dateKey: selectedKey,
    staffUsers,
    existingBookings: activeBookingsForCalendar,
    staffLeaveIdsForDate: staffLeaveMap[selectedKey] || [],
    isDateBlocked: blockedSet.has(selectedKey)
  });
  const dailyLimitReached = capacity.dailyLimitReached;
  const remainingSlots = capacity.remainingCapacity;
  const totalCapacity = capacity.totalCapacity;
  const availableStaffCount = capacity.availableStaffCount;

  const generatedSlots = dailySlots.map((slot) => {
    const eligibleStaff = filterEligibleStaff({
      date: selectedDateLabel,
      dateKey: selectedKey,
      time: slot.label,
      consultationType: consultType,
      propertyType: "",
      staffUsers,
      existingBookings: extraBookings.filter((b) => b.id !== rescheduleId),
      staffLeaveIdsForDate: staffLeaveMap[selectedKey] || [],
      isDateBlocked: blockedSet.has(selectedKey)
    });
    const noStaffLeft = eligibleStaff.length === 0;
    const isSampleLocked = sampleBookedTimes.includes(slot.label);
    return {
      label: slot.label,
      locked: dailyLimitReached || isSampleLocked || noStaffLeft
    };
  });

  useEffect(() => {
    if (selectedTime && !dailySlots.some((s) => s.label === selectedTime)) {
      setSelectedTime("");
    }
  }, [dailySlots, selectedTime]);

  async function handleContinue(e: React.MouseEvent<HTMLAnchorElement>) {
    let missing = "";
    if (!consultType) {
      missing = "Please select a Consultation Type in Session Preferences.";
    } else if (isFaceToFace && !consultLocation) {
      missing = "Please select a Location in Session Preferences.";
    } else if (needsCustomAddress && !customLocation.trim()) {
      missing = "Please enter your Address / Meeting Point in Session Preferences.";
    } else if (dailyLimitReached) {
      missing = `This date has reached the maximum of ${maxDaily} consultations per day. Please choose another date.`;
    } else if (!selectedTime) {
      missing = "Please select an available Time Slot.";
    }

    if (missing) {
      e.preventDefault();
      setErrorMsg(missing);
      return;
    }
    persistSelection();
    if (rescheduleId) {
      e.preventDefault();
      const updatedPatch: Partial<BookingRecord> = {
        date: selectedDateLabel,
        duration,
        time: selectedTime,
        type: consultType,
        location: locationSummary,
        status: "Pending"
      };
      await updateAppointmentFullRecord(rescheduleId, updatedPatch);
      if (rescheduleId === "RDS-209") {
        try {
          const raw = sessionStorage.getItem("robeen_new_booking");
          const prev = raw ? JSON.parse(raw) : { id: "RDS-209" };
          sessionStorage.setItem("robeen_new_booking", JSON.stringify({ ...prev, ...updatedPatch }));
          sessionStorage.setItem("robeen_rds209_status", "Pending");
        } catch {}
      } else {
        try {
          const overrides = JSON.parse(localStorage.getItem("robeen_client_overrides") || "{}");
          overrides[rescheduleId] = { ...(overrides[rescheduleId] || {}), ...updatedPatch };
          localStorage.setItem("robeen_client_overrides", JSON.stringify(overrides));
        } catch {}
      }
      router.push(`/dashboard/appointments/${rescheduleId}?rescheduled=1`);
      return;
    }
    router.push("/book/details");
  }

  return (
    <RoleShell role="client" routeLabel="/book" requireClientAuth>
      <main className="container">
        {rescheduleId && (
          <div className="notice">
            <strong>Rescheduling Appointment #{rescheduleId}.</strong> Choose your new date,
            duration, time slot, and session preferences below.
          </div>
        )}
        <div className="stepper">
          <div className="step-item active">
            <span className="step-num">1</span>
            <span>Select Date &amp; Time</span>
          </div>
          <div className="step-divider"></div>
          <div className="step-item">
            <span className="step-num">2</span>
            <span>Project Details</span>
          </div>
          <div className="step-divider"></div>
          <div className="step-item">
            <span className="step-num">3</span>
            <span>Confirmation</span>
          </div>
        </div>

        <div className="grid-sidebar">
          <section className="panel">
            <div className="calendar-header">
              <div>
                <p className="eyebrow" style={{ marginBottom: 4 }}>
                  Step 01
                </p>
                <h2 style={{ margin: 0 }}>{cfg.label}</h2>
              </div>
              <div className="ios-cal-controls">
                <button
                  type="button"
                  className="ios-cal-btn"
                  onClick={() => {
                    const liveNow = new Date();
                    setNow(liveNow);
                    setActiveMonthIndex(0);
                    setSelectedKey(getTodayDateKey(liveNow));
                    setSelectedDateLabel(getTodayDateLabel(liveNow));
                    setSelectedTime("");
                  }}
                >
                  Today
                </button>
                <button
                  type="button"
                  className="ios-cal-btn"
                  disabled={activeMonthIndex === 0}
                  onClick={() => setActiveMonthIndex((i) => Math.max(0, i - 1))}
                  aria-label="Previous month"
                >
                  &lsaquo;
                </button>
                <button
                  type="button"
                  className="ios-cal-btn"
                  disabled={activeMonthIndex === liveMonths.length - 1}
                  onClick={() => setActiveMonthIndex((i) => Math.min(liveMonths.length - 1, i + 1))}
                  aria-label="Next month"
                >
                  &rsaquo;
                </button>
              </div>
            </div>

            <div className="ios-cal-weekdays">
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
                  <span className="cal-dot"></span>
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
                        const lbl = formatDateLabel(cfg.year, cfg.month, day);
                        setSelectedDateLabel(lbl);
                        setSelectedTime("");
                        setErrorMsg("");
                      }}
                    >
                      {day}
                    </button>
                    <span className="cal-dot"></span>
                  </div>
                );
              })}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                marginTop: 14,
                fontSize: 12,
                color: "var(--ink-faint)"
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span
                  style={{
                    width: 14,
                    height: 4,
                    borderRadius: 999,
                    background: "var(--ink-faint)",
                    display: "inline-block"
                  }}
                ></span>
                Open slots available
              </span>
              <span>Weekends open &middot; Blocked dates unavailable</span>
            </div>

            <div className="divider"></div>

            <div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  gap: 8
                }}
              >
                <h3 style={{ marginBottom: 4 }}>{selectedDateLabel}</h3>
                <span
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: dailyLimitReached ? "var(--crimson)" : "var(--sage)"
                  }}
                >
                  {dailyLimitReached
                    ? `Daily limit reached (${totalCapacity}/${totalCapacity} booked)`
                    : `${remainingSlots} of ${totalCapacity} daily slots available`}
                </span>
              </div>
              <p style={{ fontSize: 13, color: "var(--ink-muted)", margin: "0 0 12px" }}>
                {isFriday
                  ? `Friday schedule: max ${maxDaily} consultations per staff (${totalCapacity} total across ${availableStaffCount} staff; Solat Jumaat break 12:30 PM - 2:30 PM).`
                  : `Up to ${maxDaily} consultations per staff member (${totalCapacity} total across ${availableStaffCount} staff) are accepted per day.`}
              </p>

              {dailyLimitReached && (
                <div className="notice notice-crimson" style={{ marginBottom: 12 }}>
                  All {maxDaily} consultation slots for this date are full. Please select another
                  date on the calendar.
                </div>
              )}

              <div className="slot-grid">
                {generatedSlots.length === 0 ? (
                  <div className="notice" style={{ gridColumn: "1 / -1", margin: 0 }}>
                    No consultation slots configured within staff operating hours.
                  </div>
                ) : (
                  generatedSlots.map((slot) => (
                    <button
                      key={slot.label}
                      type="button"
                      disabled={slot.locked}
                      className={`slot-btn${selectedTime === slot.label ? " selected" : ""}`}
                      onClick={() => {
                        setSelectedTime(slot.label);
                        setErrorMsg("");
                      }}
                    >
                      <span className="slot-time">{slot.label}</span>
                      <span className="slot-meta">
                        {dailyLimitReached
                          ? "Daily Limit Full"
                          : slot.locked
                            ? "Booked / Locked"
                            : selectedTime === slot.label
                              ? "Selected"
                              : "Available"}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </section>

          <aside className="panel-alt">
            <p className="eyebrow">Session Preferences</p>
            <h3>Format &amp; Location</h3>

            <div className="form-group" style={{ marginTop: 16 }}>
              <label htmlFor="consult_type">Consultation Type</label>
              <select
                id="consult_type"
                value={consultType}
                onChange={(e) => {
                  setConsultType(e.target.value);
                  setErrorMsg("");
                }}
              >
                <option value="" disabled>
                  Select consultation type...
                </option>
                <option value="Face-to-Face">Face-to-Face</option>
                <option value="Virtual (Video Call)">Virtual (Video Call)</option>
              </select>
            </div>

            {isFaceToFace && (
              <div className="form-group">
                <label htmlFor="consult_location">Location</label>
                <select
                  id="consult_location"
                  value={consultLocation}
                  onChange={(e) => {
                    const next = e.target.value;
                    setConsultLocation(next);
                    if (next === STUDIO_CONTACT.shortLocation) {
                      setLocationCoords(STUDIO_COORDS);
                    } else {
                      setLocationCoords(null);
                    }
                    setErrorMsg("");
                  }}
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

            {isFaceToFace && consultLocation === STUDIO_CONTACT.shortLocation && (
              <ConsultationMapPicker
                mode="studio"
                address={consultLocation}
                coords={STUDIO_COORDS}
                onAddressChange={() => {}}
                onCoordsChange={() => {}}
              />
            )}

            {needsCustomAddress && (
              <ConsultationMapPicker
                mode="custom"
                address={customLocation}
                coords={locationCoords}
                onAddressChange={(val) => {
                  setCustomLocation(val);
                  setErrorMsg("");
                }}
                onCoordsChange={(pos) => {
                  setLocationCoords(pos);
                  setErrorMsg("");
                }}
              />
            )}

            <div className="divider" style={{ margin: "20px 0" }}></div>

            <p className="eyebrow">Booking Summary</p>
            <div className="kv-list" style={{ margin: "12px 0 24px" }}>
              <div className="kv-label">Session Type</div>
              <div style={{ color: consultType ? "var(--ink)" : "var(--ink-faint)" }}>
                {consultType || "Not selected"}
              </div>
              {!isVirtual && (
                <>
                  <div className="kv-label">Location</div>
                  <div
                    style={{
                      color: locationSummary === "Not selected" ? "var(--ink-faint)" : "var(--ink)"
                    }}
                  >
                    {locationSummary}
                  </div>
                </>
              )}
              <div className="kv-label">Selected Date</div>
              <div style={{ fontWeight: 600 }}>{selectedDateLabel}</div>
              <div className="kv-label">Selected Time</div>
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  color: selectedTime ? "var(--ink)" : "var(--ink-faint)",
                  fontWeight: selectedTime ? 600 : 400
                }}
              >
                {selectedTime || "Not selected"}
              </div>
            </div>

            {errorMsg && (
              <div
                className="notice notice-crimson"
                style={{ marginBottom: 14, padding: "10px 12px", fontSize: 12.5 }}
              >
                {errorMsg}
              </div>
            )}

            <Link
              href={rescheduleId ? `/dashboard/appointments/${rescheduleId}` : "/book/details"}
              onClick={handleContinue}
              className="btn btn-primary"
              style={{ width: "100%" }}
            >
              {rescheduleId ? "Confirm Reschedule →" : "Continue to Project Details →"}
            </Link>
            <p className="field-hint" style={{ marginTop: 12, textAlign: "center" }}>
              {rescheduleId
                ? "Your existing project brief will be kept intact."
                : "Next: Share your property type, scope & design ideas."}
            </p>
          </aside>
        </div>
      </main>
    </RoleShell>
  );
}
