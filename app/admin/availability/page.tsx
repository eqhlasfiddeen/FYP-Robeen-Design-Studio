"use client";

import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import {
  DEFAULT_BLOCKED,
  DEFAULT_HOURS,
  MONTH_SHORT_NAMES,
  StaffHours,
  StudioUser,
  WEEKDAYS,
  formatMinutes,
  getDailyMaxForDate,
  getLiveMonths,
  getStaffHours,
  getTodayDateKey,
  isDayOpenBySchedule,
  isPastDate
} from "@/lib/studio-data";
import {
  approveBlockedDate,
  fetchBlockedDates,
  fetchStaffLeaveMap,
  fetchUsers,
  removeBlockedDate,
  toggleStaffLeaveRecord
} from "@/lib/supabase/db";

const ADMIN_SIDEBAR = [
  { href: "/admin/dashboard", label: "System Overview" },
  { href: "/admin/availability", label: "Staff Availability" },
  { href: "/admin/users", label: "Users & Roles" },
  { href: "/admin/portfolio", label: "Past Projects" }
];

const DEFAULT_LEAVE: Record<string, string[]> = {
  "2026-12-12": ["u3"],
  "2026-12-18": ["u2"]
};

const SAMPLE_ASSIGNMENTS: Record<string, Record<string, string>> = {
  "2026-12-8": { u2: "Booked (02:00 PM)", u3: "Booked (11:00 AM)" },
  "2026-12-11": { u3: "Booked (03:30 PM)" }
};

function formatKeyLabel(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const shortMonth = MONTH_SHORT_NAMES[m - 1] || "";
  return `${WEEKDAYS[dt.getDay()]}, ${d} ${shortMonth} ${y}`;
}

export default function AdminAvailabilityPage() {
  const [activeMonthIndex, setActiveMonthIndex] = useState(0);
  const [selectedKey, setSelectedKey] = useState(() => getTodayDateKey());
  const [filterId, setFilterId] = useState("all");

  const [staff, setStaff] = useState<StudioUser[]>([]);
  const [blockedSet, setBlockedSet] = useState<Set<string>>(new Set(DEFAULT_BLOCKED));
  const [pendingBlocked, setPendingBlocked] = useState<string[]>([]);
  const [hours, setHours] = useState<StaffHours>(DEFAULT_HOURS);
  const [leaveMap, setLeaveMap] = useState<Record<string, string[]>>(DEFAULT_LEAVE);
  const [actionNotice, setActionNotice] = useState("");

  useEffect(() => {
    setHours(getStaffHours());
    void fetchUsers().then((list) =>
      setStaff(list.filter((u) => u.role === "staff" && u.active))
    );
    void fetchBlockedDates().then(({ approved, pending }) => {
      setBlockedSet(new Set(approved));
      setPendingBlocked(pending);
    });
    void fetchStaffLeaveMap().then((map) => {
      if (Object.keys(map).length > 0) setLeaveMap(map);
    });
  }, []);

  async function approveBlock(key: string) {
    const ok = await approveBlockedDate(key);
    if (!ok) return;
    const nextPending = pendingBlocked.filter((k) => k !== key);
    const nextBlocked = Array.from(new Set([...Array.from(blockedSet), key])).sort();
    setPendingBlocked(nextPending);
    setBlockedSet(new Set(nextBlocked));
    setActionNotice(`Approved block-out for ${formatKeyLabel(key)}. Date is now blocked.`);
  }

  async function rejectBlock(key: string) {
    const ok = await removeBlockedDate(key);
    if (!ok) return;
    setPendingBlocked(pendingBlocked.filter((k) => k !== key));
    setActionNotice(`Rejected block-out request for ${formatKeyLabel(key)}. Date remains open.`);
  }

  async function unblockDate(key: string) {
    const ok = await removeBlockedDate(key);
    if (!ok) return;
    const nextBlocked = Array.from(blockedSet).filter((k) => k !== key);
    setBlockedSet(new Set(nextBlocked));
    setActionNotice(`Unblocked ${formatKeyLabel(key)}.`);
  }

  const pendingSet = new Set(pendingBlocked);

  async function toggleLeave(staffId: string) {
    const current = leaveMap[selectedKey] || [];
    const currentlyOnLeave = current.includes(staffId);
    const ok = await toggleStaffLeaveRecord(selectedKey, staffId, currentlyOnLeave);
    if (!ok) return;
    const nextList = currentlyOnLeave
      ? current.filter((x) => x !== staffId)
      : [...current, staffId];
    setLeaveMap({ ...leaveMap, [selectedKey]: nextList });
  }

  const liveMonths = getLiveMonths(6);
  const todayKey = getTodayDateKey();
  const cfg = liveMonths[activeMonthIndex] || liveMonths[0];
  const firstDay = new Date(cfg.year, cfg.month, 1).getDay();
  const daysInMonth = new Date(cfg.year, cfg.month + 1, 0).getDate();
  const prevMonthDays = new Date(cfg.year, cfg.month, 0).getDate();

  const [sy, sm, sd] = selectedKey.split("-").map(Number);
  const selectedDt = new Date(sy, sm - 1, sd);
  const isSelectedStudioClosed =
    blockedSet.has(selectedKey) || !isDayOpenBySchedule(selectedDt, hours.openDays);
  const selectedLeave = leaveMap[selectedKey] || [];
  const selectedBookings = SAMPLE_ASSIGNMENTS[selectedKey] || {};
  const visibleStaff = filterId === "all" ? staff : staff.filter((s) => s.id === filterId);

  return (
    <RoleShell
      role="admin"
      routeLabel="/admin/availability"
      sidebarTitle="Admin Menu"
      sidebarLinks={ADMIN_SIDEBAR}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 16,
          marginBottom: 24
        }}
      >
        <div>
          <p className="eyebrow">Team Schedule Tracking</p>
          <h1 style={{ margin: 0, fontSize: 36 }}>Staff Availability Calendar</h1>
        </div>
        <div className="form-group" style={{ margin: 0, minWidth: 220 }}>
          <label htmlFor="staff-filter" style={{ fontSize: 12 }}>
            Filter by Staff Member
          </label>
          <select id="staff-filter" value={filterId} onChange={(e) => setFilterId(e.target.value)}>
            <option value="all">All Active Staff</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {actionNotice && (
        <div className="notice notice-sage" style={{ marginBottom: 18 }}>
          {actionNotice}
        </div>
      )}

      {pendingBlocked.length > 0 && (
        <section
          className="panel"
          style={{
            marginBottom: 22,
            borderColor: "var(--ochre)",
            background: "var(--ochre-soft)"
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
              marginBottom: 12
            }}
          >
            <div>
              <p className="eyebrow" style={{ marginBottom: 2, color: "var(--ochre)" }}>
                Action Required
              </p>
              <h3 style={{ margin: 0 }}>
                Pending Block-Out Requests ({pendingBlocked.length})
              </h3>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {pendingBlocked.map((key) => (
              <div
                key={key}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                  padding: "10px 12px",
                  borderRadius: 6,
                  background: "var(--surface)",
                  border: "1px solid var(--border)"
                }}
              >
                <div>
                  <strong style={{ fontSize: 13.5 }}>{formatKeyLabel(key)}</strong>
                  <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                    Requested by staff &middot; Date remains open until approved
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => rejectBlock(key)}
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => approveBlock(key)}
                  >
                    Approve Block
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid-sidebar">
        <section className="panel">
          <div className="calendar-header">
            <h2 style={{ margin: 0 }}>{cfg.label}</h2>
            <div className="ios-cal-controls">
              <button
                type="button"
                className="ios-cal-btn"
                onClick={() => {
                  setActiveMonthIndex(0);
                  setSelectedKey(todayKey);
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
              const dt = new Date(cfg.year, cfg.month, day);
              const key = `${cfg.year}-${cfg.month + 1}-${day}`;
              const isPast = isPastDate(cfg.year, cfg.month, day);
              const isStudioClosed =
                blockedSet.has(key) || !isDayOpenBySchedule(dt, hours.openDays);
              const onLeave = leaveMap[key] || [];
              const bookings = SAMPLE_ASSIGNMENTS[key] || {};

              let dotColor = "var(--sage)";
              if (isStudioClosed) {
                dotColor = "var(--crimson)";
              } else if (pendingSet.has(key)) {
                dotColor = "var(--ochre)";
              } else if (filterId !== "all") {
                if (onLeave.includes(filterId)) dotColor = "var(--crimson)";
                else if (bookings[filterId]) dotColor = "var(--ochre)";
              } else {
                const relevantLeave = staff.some((s) => onLeave.includes(s.id));
                const hasBooking = Object.keys(bookings).length > 0;
                if (relevantLeave || hasBooking) dotColor = "var(--ochre)";
              }

              const isSelected = key === selectedKey;
              const isToday = key === todayKey;

              return (
                <div
                  key={key}
                  className={`cal-cell${isPast ? " is-disabled" : ""}${isSelected ? " is-selected" : ""}`}
                >
                  <button
                    type="button"
                    disabled={isPast}
                    className={`cal-day${isPast ? " disabled" : ""}${isToday ? " today" : ""}${isSelected ? " selected" : ""}${isStudioClosed && !isPast ? " blocked" : ""}`}
                    onClick={() => setSelectedKey(key)}
                  >
                    {day}
                  </button>
                  <span
                    className="cal-dot"
                    style={!isPast ? { background: dotColor } : undefined}
                  ></span>
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 16,
              marginTop: 16,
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
                  background: "var(--sage)",
                  display: "inline-block"
                }}
              ></span>
              All staff available
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span
                style={{
                  width: 14,
                  height: 4,
                  borderRadius: 999,
                  background: "var(--ochre)",
                  display: "inline-block"
                }}
              ></span>
              Partial (staff on leave / booked)
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span
                style={{
                  width: 14,
                  height: 4,
                  borderRadius: 999,
                  background: "var(--crimson)",
                  display: "inline-block"
                }}
              ></span>
              Studio closed / blocked
            </span>
          </div>
        </section>

        <aside className="panel-alt">
          <p className="eyebrow">Selected Date</p>
          <h3 style={{ marginBottom: 6 }}>{formatKeyLabel(selectedKey)}</h3>
          <p style={{ fontSize: 13, color: "var(--ink-muted)", margin: "0 0 18px" }}>
            {isSelectedStudioClosed
              ? "Studio closed / blocked on this date."
              : `Studio open (${formatMinutes(hours.startMinutes)} - ${formatMinutes(hours.endMinutes)}) · Max ${getDailyMaxForDate(selectedKey)} slots/staff${getDailyMaxForDate(selectedKey) === 3 ? " (Friday)" : ""}`}
          </p>

          {pendingSet.has(selectedKey) && (
            <div
              className="notice"
              style={{
                marginBottom: 14,
                padding: "10px 12px",
                fontSize: 12.5,
                borderColor: "var(--ochre)",
                background: "var(--ochre-soft)"
              }}
            >
              <strong>Pending block-out request</strong>
              <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => approveBlock(selectedKey)}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => rejectBlock(selectedKey)}
                >
                  Reject
                </button>
              </div>
            </div>
          )}

          {blockedSet.has(selectedKey) && (
            <div style={{ marginBottom: 14 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => unblockDate(selectedKey)}
              >
                Unblock Date
              </button>
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {visibleStaff.map((member) => {
              const isOnLeave = selectedLeave.includes(member.id);
              const bookedNote = selectedBookings[member.id];

              const maxDailyForKey = getDailyMaxForDate(selectedKey);
              let statusText = `Available (0/${maxDailyForKey} slots)`;
              let statusCls = "status-confirmed";
              if (isSelectedStudioClosed) {
                statusText = "Studio Closed";
                statusCls = "status-completed";
              } else if (isOnLeave) {
                statusText = "On Leave / Unavailable";
                statusCls = "status-cancelled";
              } else if (bookedNote) {
                statusText = `${bookedNote} (1/${maxDailyForKey} slots)`;
                statusCls = "status-pending";
              }

              return (
                <div
                  key={member.id}
                  style={{
                    border: "1px solid var(--border)",
                    background: "var(--surface)",
                    borderRadius: 4,
                    padding: "12px 14px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{member.name}</div>
                    <span className={`status ${statusCls}`} style={{ marginTop: 4 }}>
                      {statusText}
                    </span>
                  </div>
                  {!isSelectedStudioClosed && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => toggleLeave(member.id)}
                    >
                      {isOnLeave ? "Mark Available" : "Mark Unavailable"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </RoleShell>
  );
}
