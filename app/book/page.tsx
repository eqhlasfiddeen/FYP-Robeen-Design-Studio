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
import {
  BookingRecord,
  DEFAULT_HOURS,
  DURATION_OPTIONS,
  MONTHS,
  SAMPLE_CLIENT_APPOINTMENTS,
  StaffHours,
  TODAY_KEY,
  formatDateLabel,
  formatMinutes,
  getBlockedList,
  getStaffHours,
  isDayOpenBySchedule
} from "@/lib/studio-data";

const BOOKED_MINUTES_BY_DATE: Record<string, number[]> = {
  "2026-12-8": [840],
  "2026-12-11": [930]
};

const CONSULTATION_PURPOSES = [
  {
    value: "initial",
    label: "Initial Inquiry / Quick Idea Chat",
    recommendedMins: 60
  },
  {
    value: "layout",
    label: "Floor Plan & Space Layout Review",
    recommendedMins: 90
  },
  {
    value: "renovation",
    label: "Full Home / Condo Renovation Planning",
    recommendedMins: 120
  },
  {
    value: "blueprint",
    label: "Multi-Storey / Blueprint & Material Review",
    recommendedMins: 150
  },
  {
    value: "site-walkthrough",
    label: "On-Site Walkthrough / Large Commercial Project",
    recommendedMins: 180
  }
];

const DURATION_GUIDES: Record<string, string> = {
  "1 hour": "Best for initial inquiry, budget check, or single-room design advice.",
  "1 hour 30 minutes": "Best for floor plan review, layout ideas, and moodboard discussion.",
  "2 hours": "Best for full home/condo renovation planning across multiple spaces.",
  "2 hours 30 minutes": "Best for multi-storey design or detailed blueprint & technical review.",
  "3 hours": "Best for on-site walkthroughs, full-scale builds, or commercial fit-outs."
};

export default function BookPage() {
  const router = useRouter();
  const [activeMonthIndex, setActiveMonthIndex] = useState(0);
  const [selectedKey, setSelectedKey] = useState("2026-12-8");
  const [selectedDateLabel, setSelectedDateLabel] = useState("Tue, 8 Dec 2026");

  const [staffHours, setStaffHours] = useState<StaffHours>(DEFAULT_HOURS);
  const [blockedSet, setBlockedSet] = useState<Set<string>>(new Set(["2026-12-25", "2027-1-1"]));

  const [duration, setDuration] = useState("");
  const [consultPurpose, setConsultPurpose] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [consultType, setConsultType] = useState("");
  const [consultLocation, setConsultLocation] = useState("");
  const [customLocation, setCustomLocation] = useState("");
  const [locationCoords, setLocationCoords] = useState<LatLng | null>(null);
  const [virtualPlatform, setVirtualPlatform] = useState("");
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setStaffHours(getStaffHours());
    setBlockedSet(new Set(getBlockedList()));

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
        if (existing.duration) setDuration(existing.duration);
        if (existing.type) setConsultType(existing.type);
        if (existing.location) {
          if (existing.location.startsWith("Online (")) {
            const plat = existing.location.replace("Online (", "").replace(")", "");
            if (plat === "Google Meet" || plat === "Zoom") setVirtualPlatform(plat);
          } else if (existing.location.startsWith("Client's Property / Site Visit")) {
            setConsultLocation("Client's Property / Site Visit");
            const parts = existing.location.split(" - ");
            if (parts[1]) setCustomLocation(parts.slice(1).join(" - "));
          } else if (existing.location.startsWith("Other Meeting Point")) {
            setConsultLocation("Other Meeting Point");
            const parts = existing.location.split(" - ");
            if (parts[1]) setCustomLocation(parts.slice(1).join(" - "));
          } else {
            setConsultLocation("Robeen Design Studio, KL");
          }
        }
      }
    }
  }, []);

  const maxMins =
    staffHours.allowedDurations === "both" ? 90 : Number(staffHours.allowedDurations || 180);
  const allowedDurationOptions = DURATION_OPTIONS.filter((opt) => opt.mins <= maxMins);

  const isFaceToFace = consultType === "Face-to-Face";
  const isVirtual = consultType === "Virtual (Video Call)";
  const needsCustomAddress =
    isFaceToFace &&
    (consultLocation === "Client's Property / Site Visit" ||
      consultLocation === "Other Meeting Point");

  let locationSummary = "Not selected";
  if (isVirtual) {
    locationSummary = virtualPlatform
      ? `Online (${virtualPlatform})`
      : "Online (platform not selected)";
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
      isFaceToFace && consultLocation === "Robeen Design Studio, KL"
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

  const cfg = MONTHS[activeMonthIndex];
  const firstDay = new Date(cfg.year, cfg.month, 1).getDay();
  const daysInMonth = new Date(cfg.year, cfg.month + 1, 0).getDate();
  const prevMonthDays = new Date(cfg.year, cfg.month, 0).getDate();

  const durObj = DURATION_OPTIONS.find((opt) => opt.label === duration);
  const durMins = durObj ? durObj.mins : 60;
  const closingCutoff = staffHours.endMinutes + 60;
  const bookedStarts = BOOKED_MINUTES_BY_DATE[selectedKey] || [];
  const generatedSlots: { label: string; locked: boolean }[] = [];

  if (duration) {
    for (
      let t = staffHours.startMinutes;
      t <= staffHours.endMinutes && t + durMins <= closingCutoff;
      t += durMins
    ) {
      const startLabel = formatMinutes(t);
      const endLabel = formatMinutes(t + durMins);
      const locked = bookedStarts.some(
        (bStart) => Math.max(t, bStart) < Math.min(t + durMins, bStart + 60)
      );
      generatedSlots.push({ label: `${startLabel} - ${endLabel}`, locked });
    }
  }

  function handleContinue(e: React.MouseEvent<HTMLAnchorElement>) {
    let missing = "";
    if (!consultType) {
      missing = "Please select a Consultation Type in Session Preferences.";
    } else if (isFaceToFace && !consultLocation) {
      missing = "Please select a Location in Session Preferences.";
    } else if (needsCustomAddress && !customLocation.trim()) {
      missing = "Please enter your Address / Meeting Point in Session Preferences.";
    } else if (isVirtual && !virtualPlatform) {
      missing = "Please select a Preferred Platform in Session Preferences.";
    } else if (!duration) {
      missing = "Please select a Session Duration.";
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
      const updatedPatch: Partial<BookingRecord> = {
        date: selectedDateLabel,
        duration,
        time: selectedTime,
        type: consultType,
        location: locationSummary,
        status: "Pending"
      };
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
                    setActiveMonthIndex(0);
                    setSelectedKey(TODAY_KEY);
                    const lbl = formatDateLabel(2026, 11, 7);
                    setSelectedDateLabel(lbl);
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
                  disabled={activeMonthIndex === MONTHS.length - 1}
                  onClick={() => setActiveMonthIndex((i) => Math.min(MONTHS.length - 1, i + 1))}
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
                const isPast = cfg.year === 2026 && cfg.month === 11 && day < 7;
                const isClosed =
                  blockedSet.has(key) || !isDayOpenBySchedule(d, staffHours.openDays);
                const isDisabled = isPast || isClosed;
                const isSelected = key === selectedKey && !isDisabled;
                const isToday = key === TODAY_KEY;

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
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: "var(--ink-faint)",
                    display: "inline-block"
                  }}
                ></span>
                Open slots available
              </span>
              <span>Weekends open &middot; Blocked dates unavailable</span>
            </div>

            <div className="divider"></div>

            <div className="grid-2" style={{ marginBottom: 14, alignItems: "start" }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="consult_purpose">
                  What are you consulting about?{" "}
                  <span style={{ fontWeight: 400, color: "var(--ink-faint)" }}>(Optional Guide)</span>
                </label>
                <select
                  id="consult_purpose"
                  value={consultPurpose}
                  onChange={(e) => {
                    const val = e.target.value;
                    setConsultPurpose(val);
                    const matched = CONSULTATION_PURPOSES.find((p) => p.value === val);
                    if (matched && allowedDurationOptions.length > 0) {
                      const exactOrBest =
                        allowedDurationOptions.find((o) => o.mins === matched.recommendedMins) ||
                        [...allowedDurationOptions]
                          .reverse()
                          .find((o) => o.mins <= matched.recommendedMins) ||
                        allowedDurationOptions[allowedDurationOptions.length - 1];
                      if (exactOrBest) {
                        setDuration(exactOrBest.label);
                        setSelectedTime("");
                      }
                    }
                    setErrorMsg("");
                  }}
                >
                  <option value="">Not sure? Pick your project scope...</option>
                  {CONSULTATION_PURPOSES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <p className="field-hint">
                  Select your scope and we will recommend a suitable duration.
                </p>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="session_duration">Session Duration</label>
                <select
                  id="session_duration"
                  value={duration}
                  onChange={(e) => {
                    setDuration(e.target.value);
                    setSelectedTime("");
                    setErrorMsg("");
                  }}
                >
                  <option value="" disabled>
                    Select session duration...
                  </option>
                  {allowedDurationOptions.map((opt) => {
                    const matchedPurpose = CONSULTATION_PURPOSES.find(
                      (p) => p.value === consultPurpose
                    );
                    const isRecommended =
                      matchedPurpose &&
                      (allowedDurationOptions.find(
                        (o) => o.mins === matchedPurpose.recommendedMins
                      )?.label === opt.label ||
                        (!allowedDurationOptions.some(
                          (o) => o.mins === matchedPurpose.recommendedMins
                        ) &&
                          allowedDurationOptions[allowedDurationOptions.length - 1]?.label ===
                            opt.label));
                    return (
                      <option key={opt.label} value={opt.label}>
                        {opt.label}
                        {isRecommended ? " (Recommended)" : ""}
                      </option>
                    );
                  })}
                </select>
                <p className="field-hint">
                  {duration && DURATION_GUIDES[duration]
                    ? DURATION_GUIDES[duration]
                    : "Choose how long you need before viewing open time slots."}
                </p>
              </div>
            </div>

            {!duration && (
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: "1px solid var(--line)",
                  background: "var(--surface)",
                  fontSize: 12,
                  color: "var(--ink-muted)",
                  marginBottom: 16,
                  lineHeight: 1.6
                }}
              >
                <strong style={{ color: "var(--ink)" }}>Duration Guide:</strong>{" "}
                <strong>1 hr</strong> (Quick inquiry) &middot;{" "}
                <strong>1 hr 30 min</strong> (Floor plan review) &middot;{" "}
                <strong>2 hrs</strong> (Full renovation) &middot;{" "}
                <strong>2.5 - 3 hrs</strong> (Blueprint / Site visit)
              </div>
            )}

            {!duration ? (
              <div className="notice" style={{ marginBottom: 0 }}>
                Please select a session duration above to view available booking times.
              </div>
            ) : (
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
                  <span style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                    {duration} studio session
                  </span>
                </div>
                <p style={{ fontSize: 13, color: "var(--ink-muted)", margin: "0 0 12px" }}>
                  Locked slots indicate existing bookings to prevent double-booking.
                </p>

                <div className="slot-grid">
                  {generatedSlots.length === 0 ? (
                    <div className="notice" style={{ gridColumn: "1 / -1", margin: 0 }}>
                      No slots fit within staff operating hours for this duration.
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
                          {slot.locked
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
            )}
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
                    if (next === "Robeen Design Studio, KL") {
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
                  <option value="Robeen Design Studio, KL">Robeen Design Studio, KL</option>
                  <option value="Client's Property / Site Visit">
                    Client&apos;s Property / Site Visit
                  </option>
                  <option value="Other Meeting Point">Other Meeting Point</option>
                </select>
              </div>
            )}

            {isFaceToFace && consultLocation === "Robeen Design Studio, KL" && (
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

            {isVirtual && (
              <div className="form-group">
                <label htmlFor="virtual_platform">Preferred Platform</label>
                <select
                  id="virtual_platform"
                  value={virtualPlatform}
                  onChange={(e) => {
                    setVirtualPlatform(e.target.value);
                    setErrorMsg("");
                  }}
                >
                  <option value="" disabled>
                    Select platform...
                  </option>
                  <option value="Google Meet">Google Meet</option>
                  <option value="Zoom">Zoom</option>
                </select>
              </div>
            )}

            <div className="divider" style={{ margin: "20px 0" }}></div>

            <p className="eyebrow">Booking Summary</p>
            <div className="kv-list" style={{ margin: "12px 0 24px" }}>
              <div className="kv-label">Session Type</div>
              <div style={{ color: consultType ? "var(--ink)" : "var(--ink-faint)" }}>
                {consultType || "Not selected"}
              </div>
              <div className="kv-label">Location</div>
              <div
                style={{
                  color: locationSummary === "Not selected" ? "var(--ink-faint)" : "var(--ink)"
                }}
              >
                {locationSummary}
              </div>
              <div className="kv-label">Selected Date</div>
              <div style={{ fontWeight: 600 }}>{selectedDateLabel}</div>
              <div className="kv-label">Duration</div>
              <div
                style={{
                  color: duration ? "var(--ink)" : "var(--ink-faint)",
                  fontWeight: duration ? 600 : 400
                }}
              >
                {duration || "Not selected"}
              </div>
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
