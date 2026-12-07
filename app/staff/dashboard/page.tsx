"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import { BookingRecord, STATUS_CLASS } from "@/lib/studio-data";

const STAFF_SIDEBAR = [
  { href: "/staff/dashboard", label: "Calendar & Bookings" },
  { href: "/staff/book", label: "Book for Client" },
  { href: "/staff/settings", label: "Availability & Hours" }
];

export default function StaffDashboardPage() {
  const [createdBanner, setCreatedBanner] = useState(false);
  const [rds209, setRds209] = useState({
    date: "Tue, 8 Dec 2026",
    time: "11:00 AM",
    property: "Semi-Detached House",
    status: "Pending"
  });
  const [staffBookings, setStaffBookings] = useState<BookingRecord[]>([]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("created") === "1") setCreatedBanner(true);

    let nextDate = "Tue, 8 Dec 2026";
    let nextTime = "11:00 AM";
    let nextProp = "Semi-Detached House";
    let nextStatus = "Pending";

    const raw = sessionStorage.getItem("robeen_new_booking");
    if (raw) {
      try {
        const b: BookingRecord = JSON.parse(raw);
        nextDate = b.date;
        nextTime = b.time;
        nextProp = b.property;
        nextStatus = b.status || "Pending";
      } catch {}
    }

    const savedStatus = sessionStorage.getItem("robeen_rds209_status");
    if (savedStatus && STATUS_CLASS[savedStatus]) {
      nextStatus = savedStatus;
    }

    setRds209({ date: nextDate, time: nextTime, property: nextProp, status: nextStatus });

    try {
      const list = JSON.parse(localStorage.getItem("robeen_staff_bookings") || "[]");
      if (Array.isArray(list)) setStaffBookings(list);
    } catch {}
  }, []);

  const rds209Class = STATUS_CLASS[rds209.status] || "status-pending";

  return (
    <RoleShell
      role="staff"
      routeLabel="/staff/dashboard"
      sidebarTitle="Staff Menu"
      sidebarLinks={STAFF_SIDEBAR}
    >
      {createdBanner && (
        <div className="notice notice-sage">
          Client consultation booked and added to the schedule.
        </div>
      )}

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
          <p className="eyebrow">Centralized Schedule</p>
          <h1 style={{ margin: 0, fontSize: 36 }}>Upcoming Consultations</h1>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/staff/book" className="btn btn-primary btn-sm">
            + Book for Client
          </Link>
          <Link href="/staff/settings" className="btn btn-secondary btn-sm">
            Manage Studio Hours &rarr;
          </Link>
        </div>
      </div>

      <section className="panel" style={{ marginBottom: 24 }}>
        <div className="calendar-header">
          <h3 style={{ margin: 0 }}>This Week &middot; 7&ndash;12 Dec</h3>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--ink-muted)" }}>
            {4 + staffBookings.length} Scheduled Sessions
          </span>
        </div>
        <div className="grid-3" style={{ gap: 12 }}>
          <div className="panel-alt" style={{ padding: 14 }}>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--ink-faint)" }}>
              {rds209.date.toUpperCase()}
            </div>
            <div style={{ fontWeight: 600, margin: "6px 0 4px" }}>
              {rds209.time} &middot; Aisyah R.
            </div>
            <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginBottom: 8 }}>
              {rds209.property}
            </div>
            <Link href="/staff/appointments/RDS-209" className={`status ${rds209Class}`}>
              {rds209.status} &middot; Review &rarr;
            </Link>
          </div>

          <div className="panel-alt" style={{ padding: 14 }}>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--ink-faint)" }}>
              TUE, 8 DEC
            </div>
            <div style={{ fontWeight: 600, margin: "6px 0 4px" }}>02:00 PM &middot; Daniel Lim</div>
            <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginBottom: 8 }}>
              Condominium Fit-out
            </div>
            <Link href="/staff/appointments/RDS-207" className="status status-confirmed">
              Confirmed &middot; View &rarr;
            </Link>
          </div>

          <div className="panel-alt" style={{ padding: 14 }}>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--ink-faint)" }}>
              FRI, 11 DEC
            </div>
            <div style={{ fontWeight: 600, margin: "6px 0 4px" }}>
              03:30 PM &middot; Farah Studio
            </div>
            <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginBottom: 8 }}>
              Boutique Showroom
            </div>
            <Link href="/staff/appointments/RDS-204" className="status status-confirmed">
              Confirmed &middot; View &rarr;
            </Link>
          </div>
        </div>
      </section>

      <section className="panel">
        <h3 style={{ marginBottom: 14 }}>All Consultation Requests</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Client</th>
                <th>Date &amp; Time</th>
                <th>Property Type</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {staffBookings.map((item) => (
                <tr key={item.id}>
                  <td style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>{item.id}</td>
                  <td>
                    <strong>{item.clientName}</strong>
                    <br />
                    <span style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                      {item.clientPhone}
                    </span>
                  </td>
                  <td>
                    <strong>{item.date}</strong>
                    <br />
                    <span
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: 12.5,
                        color: "var(--ink-muted)"
                      }}
                    >
                      {item.time}
                    </span>
                  </td>
                  <td>{item.property}</td>
                  <td>
                    <span className={`status ${STATUS_CLASS[item.status] || "status-confirmed"}`}>
                      {item.status}
                    </span>
                  </td>
                  <td>
                    <Link
                      href={`/staff/appointments/${item.id}`}
                      className="btn btn-secondary btn-sm"
                    >
                      View Details
                    </Link>
                  </td>
                </tr>
              ))}

              <tr>
                <td style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>RDS-209</td>
                <td>
                  <strong>Aisyah Rahman</strong>
                  <br />
                  <span style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>+60 12-345 6789</span>
                </td>
                <td>
                  <strong>{rds209.date}</strong>
                  <br />
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 12.5,
                      color: "var(--ink-muted)"
                    }}
                  >
                    {rds209.time}
                  </span>
                </td>
                <td>{rds209.property}</td>
                <td>
                  <span className={`status ${rds209Class}`}>{rds209.status}</span>
                </td>
                <td>
                  <Link href="/staff/appointments/RDS-209" className="btn btn-primary btn-sm">
                    Review Brief &rarr;
                  </Link>
                </td>
              </tr>

              <tr>
                <td style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>RDS-207</td>
                <td>
                  <strong>Daniel Lim</strong>
                  <br />
                  <span style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>+60 17-890 1122</span>
                </td>
                <td>
                  <strong>Tue, 8 Dec 2026</strong>
                  <br />
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 12.5,
                      color: "var(--ink-muted)"
                    }}
                  >
                    02:00 PM
                  </span>
                </td>
                <td>Condominium / Residence</td>
                <td>
                  <span className="status status-confirmed">Confirmed</span>
                </td>
                <td>
                  <Link href="/staff/appointments/RDS-207" className="btn btn-secondary btn-sm">
                    View Details
                  </Link>
                </td>
              </tr>

              <tr>
                <td style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>RDS-204</td>
                <td>
                  <strong>Farah Nadia (Nadia Co.)</strong>
                  <br />
                  <span style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>+60 19-221 4400</span>
                </td>
                <td>
                  <strong>Fri, 11 Dec 2026</strong>
                  <br />
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 12.5,
                      color: "var(--ink-muted)"
                    }}
                  >
                    03:30 PM
                  </span>
                </td>
                <td>Boutique / Retail Space</td>
                <td>
                  <span className="status status-confirmed">Confirmed</span>
                </td>
                <td>
                  <Link href="/staff/appointments/RDS-204" className="btn btn-secondary btn-sm">
                    View Details
                  </Link>
                </td>
              </tr>

              <tr>
                <td style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>RDS-198</td>
                <td>
                  <strong>Hafizuddin Ali</strong>
                  <br />
                  <span style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>+60 13-774 9081</span>
                </td>
                <td>
                  <strong>Thu, 3 Dec 2026</strong>
                  <br />
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 12.5,
                      color: "var(--ink-muted)"
                    }}
                  >
                    09:30 AM
                  </span>
                </td>
                <td>Terrace / Link House</td>
                <td>
                  <span className="status status-completed">Completed</span>
                </td>
                <td>
                  <Link href="/staff/appointments/RDS-198" className="btn btn-ghost btn-sm">
                    Archive
                  </Link>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </RoleShell>
  );
}
