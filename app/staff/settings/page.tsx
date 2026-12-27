"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import { DEFAULT_BLOCKED, MONTH_SHORT_NAMES, getLiveMonths, isPastDate } from "@/lib/studio-data";
import {
  fetchBlockedDates,
  removeBlockedDate,
  requestBlockedDate
} from "@/lib/supabase/db";

const STAFF_SIDEBAR = [
  { href: "/staff/dashboard", label: "Calendar & Bookings" },
  { href: "/staff/book", label: "Book for Client" },
  { href: "/staff/settings", label: "Availability & Hours" },
  { href: "/staff/profile", label: "Edit Profile" }
];

function formatKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  const shortMonth = MONTH_SHORT_NAMES[m - 1] || "";
  return `${d} ${shortMonth} ${y}`;
}

export default function StaffSettingsPage() {
  const [blockedList, setBlockedList] = useState<string[]>(DEFAULT_BLOCKED);
  const [pendingList, setPendingList] = useState<string[]>([]);
  const [activeMonthIndex, setActiveMonthIndex] = useState(0);
  const [noticeMsg, setNoticeMsg] = useState("");

  useEffect(() => {
    void fetchBlockedDates().then(({ approved, pending }) => {
      setBlockedList(approved);
      setPendingList(pending);
    });
  }, []);

  async function toggleDate(key: string) {
    if (blockedList.includes(key)) {
      const ok = await removeBlockedDate(key);
      if (ok) {
        setBlockedList(blockedList.filter((k) => k !== key));
        setNoticeMsg(`Unblocked ${formatKey(key)}.`);
      }
      return;
    }

    if (pendingList.includes(key)) {
      const ok = await removeBlockedDate(key);
      if (ok) {
        setPendingList(pendingList.filter((k) => k !== key));
        setNoticeMsg(`Cancelled block-out request for ${formatKey(key)}.`);
      }
      return;
    }

    const ok = await requestBlockedDate(key);
    if (ok) {
      setPendingList([...pendingList, key].sort());
      setNoticeMsg(
        `Block-out request submitted for ${formatKey(key)}. It will take effect once approved by an Admin.`
      );
    }
  }

  const liveMonths = getLiveMonths(6);
  const cfg = liveMonths[activeMonthIndex] || liveMonths[0];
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
      <h1 style={{ marginBottom: 24, fontSize: 36 }}>Block Out Dates</h1>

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
              disabled={activeMonthIndex === liveMonths.length - 1}
              onClick={() => setActiveMonthIndex((i) => Math.min(liveMonths.length - 1, i + 1))}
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
            const isPast = isPastDate(cfg.year, cfg.month, day);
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
                width: 14,
                height: 4,
                borderRadius: 999,
                background: "var(--ochre)",
                display: "inline-block"
              }}
            ></span>
            Pending Admin approval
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
