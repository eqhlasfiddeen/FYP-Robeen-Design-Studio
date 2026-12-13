"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import {
  DEFAULT_BLOCKED,
  DEFAULT_HOURS,
  MONTHS,
  StaffHours,
  getBlockedList,
  getPendingBlockedList,
  getStaffHours,
  saveBlockedList,
  savePendingBlockedList
} from "@/lib/studio-data";

const STAFF_SIDEBAR = [
  { href: "/staff/dashboard", label: "Calendar & Bookings" },
  { href: "/staff/book", label: "Book for Client" },
  { href: "/staff/settings", label: "Availability & Hours" }
];

function formatKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  const shortMonth = m === 12 ? "Dec" : "Jan";
  return `${d} ${shortMonth} ${y}`;
}

export default function StaffSettingsPage() {
  const [openDays, setOpenDays] = useState<StaffHours["openDays"]>(DEFAULT_HOURS.openDays);
  const [allowedDurations, setAllowedDurations] = useState(DEFAULT_HOURS.allowedDurations);
  const [startMinutes, setStartMinutes] = useState(String(DEFAULT_HOURS.startMinutes));
  const [endMinutes, setEndMinutes] = useState(String(DEFAULT_HOURS.endMinutes));
  const [blockedList, setBlockedList] = useState<string[]>(DEFAULT_BLOCKED);
  const [pendingList, setPendingList] = useState<string[]>([]);
  const [activeMonthIndex, setActiveMonthIndex] = useState(0);
  const [noticeMsg, setNoticeMsg] = useState("");

  useEffect(() => {
    const h = getStaffHours();
    setOpenDays(h.openDays);
    setAllowedDurations(h.allowedDurations);
    setStartMinutes(String(h.startMinutes));
    setEndMinutes(String(h.endMinutes));
    setBlockedList(getBlockedList());
    setPendingList(getPendingBlockedList());
  }, []);

  function handleSaveHours(e: React.FormEvent) {
    e.preventDefault();
    localStorage.setItem(
      "robeen_staff_hours",
      JSON.stringify({
        openDays,
        allowedDurations,
        startMinutes: Number(startMinutes),
        endMinutes: Number(endMinutes)
      })
    );
    setNoticeMsg("Studio availability hours updated.");
  }

  function toggleDate(key: string) {
    if (blockedList.includes(key)) {
      const nextBlocked = blockedList.filter((k) => k !== key);
      setBlockedList(nextBlocked);
      saveBlockedList(nextBlocked);
      setNoticeMsg(`Unblocked ${formatKey(key)}.`);
      return;
    }

    if (pendingList.includes(key)) {
      const nextPending = pendingList.filter((k) => k !== key);
      setPendingList(nextPending);
      savePendingBlockedList(nextPending);
      setNoticeMsg(`Cancelled block-out request for ${formatKey(key)}.`);
      return;
    }

    const nextPending = [...pendingList, key].sort();
    setPendingList(nextPending);
    savePendingBlockedList(nextPending);
    setNoticeMsg(
      `Block-out request submitted for ${formatKey(key)}. It will take effect once approved by an Admin.`
    );
  }

  const cfg = MONTHS[activeMonthIndex];
  const blockedSet = new Set(blockedList);
  const pendingSet = new Set(pendingList);
  const firstDay = new Date(cfg.year, cfg.month, 1).getDay();
  const daysInMonth = new Date(cfg.year, cfg.month + 1, 0).getDate();
  const prevMonthDays = new Date(cfg.year, cfg.month, 0).getDate();

  return (
    <RoleShell
      role="staff"
      routeLabel="/staff/settings"
      sidebarTitle="Staff Menu"
      sidebarLinks={STAFF_SIDEBAR}
    >
      {noticeMsg && <div className="notice notice-sage">{noticeMsg}</div>}

      <p className="eyebrow">Operations Configuration</p>
      <h1 style={{ marginBottom: 24, fontSize: 36 }}>Staff Availability &amp; Studio Hours</h1>

      <form onSubmit={handleSaveHours} className="panel" style={{ marginBottom: 24 }}>
        <div className="grid-2">
          <div className="form-group">
            <label htmlFor="open-days">Operational Days</label>
            <select
              id="open-days"
              value={openDays}
              onChange={(e) => setOpenDays(e.target.value as StaffHours["openDays"])}
            >
              <option value="mon-sun">Monday - Sunday (Open Weekends)</option>
              <option value="mon-sat">Monday - Saturday (Closed Sunday)</option>
              <option value="mon-fri">Monday - Friday (Weekdays Only)</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="slot-duration">Allowed Session Durations</label>
            <select
              id="slot-duration"
              value={allowedDurations}
              onChange={(e) => setAllowedDurations(e.target.value)}
            >
              <option value="180">Up to 3 hours (1 hr - 3 hrs)</option>
              <option value="120">Up to 2 hours (1 hr - 2 hrs)</option>
              <option value="90">Up to 1 hour 30 minutes</option>
              <option value="60">1 hour only</option>
            </select>
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label htmlFor="start-time">First Consultation Slot</label>
            <select
              id="start-time"
              value={startMinutes}
              onChange={(e) => setStartMinutes(e.target.value)}
            >
              <option value="480">08:00 AM</option>
              <option value="510">08:30 AM</option>
              <option value="540">09:00 AM</option>
              <option value="570">09:30 AM</option>
              <option value="600">10:00 AM</option>
              <option value="630">10:30 AM</option>
              <option value="660">11:00 AM</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="end-time">Last Consultation Slot</label>
            <select
              id="end-time"
              value={endMinutes}
              onChange={(e) => setEndMinutes(e.target.value)}
            >
              <option value="900">03:00 PM</option>
              <option value="960">04:00 PM</option>
              <option value="1020">05:00 PM</option>
              <option value="1080">06:00 PM</option>
              <option value="1140">07:00 PM</option>
            </select>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
          <Link href="/staff/dashboard" className="btn btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary">
            Save Hours
          </button>
        </div>
      </form>

      <section className="panel">
        <div className="calendar-header">
          <div>
            <p className="eyebrow" style={{ marginBottom: 4 }}>
              Manual Date Blocking
            </p>
            <h2 style={{ margin: 0 }}>{cfg.label}</h2>
          </div>
          <div className="ios-cal-controls">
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
        <p style={{ fontSize: 13.5, color: "var(--ink-muted)", margin: "0 0 18px" }}>
          Click any open date to request a block-out. Requests require{" "}
          <strong>Admin approval</strong> before the date is blocked from the booking calendar (
          <code>/book</code>).
        </p>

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
            const key = `${cfg.year}-${cfg.month + 1}-${day}`;
            const isPast = cfg.year === 2026 && cfg.month === 11 && day < 7;
            const isBlocked = blockedSet.has(key);
            const isPending = pendingSet.has(key);

            return (
              <div
                key={key}
                className={`cal-cell${isPast ? " is-disabled" : ""}${isBlocked ? " is-blocked" : ""}`}
              >
                <button
                  type="button"
                  disabled={isPast}
                  className={`cal-day${isPast ? " disabled" : ""}${isBlocked ? " blocked" : ""}`}
                  style={
                    isPending && !isBlocked
                      ? {
                          background: "var(--ochre-soft)",
                          color: "var(--ochre)",
                          borderColor: "var(--ochre)"
                        }
                      : undefined
                  }
                  onClick={() => toggleDate(key)}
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
            flexWrap: "wrap",
            gap: 16,
            marginTop: 14,
            fontSize: 12,
            color: "var(--ink-muted)"
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: "var(--ochre)",
                display: "inline-block"
              }}
            ></span>
            Pending Admin approval
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: "var(--crimson)",
                display: "inline-block"
              }}
            ></span>
            Blocked (Approved)
          </span>
        </div>

        <div className="divider"></div>

        <div style={{ marginBottom: 18 }}>
          <strong style={{ fontSize: 13.5, display: "block", marginBottom: 10 }}>
            Pending Admin Approval
          </strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {pendingList.length === 0 ? (
              <span style={{ fontSize: 13, color: "var(--ink-faint)" }}>
                No pending block-out requests.
              </span>
            ) : (
              pendingList.map((key) => (
                <span
                  key={key}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "5px 10px",
                    border: "1px solid var(--ochre)",
                    background: "var(--ochre-soft)",
                    color: "var(--ochre)",
                    borderRadius: 4,
                    fontSize: 12.5,
                    fontFamily: "var(--font-mono)"
                  }}
                >
                  <span>{formatKey(key)} (Pending)</span>
                  <button
                    type="button"
                    aria-label={`Cancel request ${formatKey(key)}`}
                    onClick={() => toggleDate(key)}
                    style={{
                      border: "none",
                      background: "none",
                      color: "var(--ochre)",
                      cursor: "pointer",
                      fontSize: 13,
                      fontWeight: 700,
                      padding: "0 2px"
                    }}
                  >
                    x
                  </button>
                </span>
              ))
            )}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            marginBottom: 10
          }}
        >
          <strong style={{ fontSize: 13.5 }}>Approved Blocked Dates</strong>
          <Link href="/book" style={{ fontSize: 13, color: "var(--accent)", fontWeight: 600 }}>
            Preview Client Calendar (/book) &rarr;
          </Link>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {blockedList.length === 0 ? (
            <span style={{ fontSize: 13, color: "var(--ink-faint)" }}>No dates blocked.</span>
          ) : (
            blockedList.map((key) => (
              <span
                key={key}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "5px 10px",
                  border: "1px solid var(--border-strong)",
                  background: "var(--crimson-soft)",
                  color: "var(--crimson)",
                  borderRadius: 4,
                  fontSize: 12.5,
                  fontFamily: "var(--font-mono)"
                }}
              >
                <span>{formatKey(key)}</span>
                <button
                  type="button"
                  aria-label={`Unblock ${formatKey(key)}`}
                  onClick={() => toggleDate(key)}
                  style={{
                    border: "none",
                    background: "none",
                    color: "var(--crimson)",
                    cursor: "pointer",
                    fontSize: 13,
                    fontWeight: 700,
                    padding: "0 2px"
                  }}
                >
                  x
                </button>
              </span>
            ))
          )}
        </div>
      </section>
    </RoleShell>
  );
}
