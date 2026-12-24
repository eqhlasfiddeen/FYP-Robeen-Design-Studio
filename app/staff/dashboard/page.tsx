"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import {
  BookingRecord,
  SAMPLE_STAFF_APPOINTMENTS,
  STATUS_CLASS,
  getRescheduledMap
} from "@/lib/studio-data";
import { fetchAppointments, fetchUsers } from "@/lib/supabase/db";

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
  const [rescheduledMap, setRescheduledMap] = useState<Record<string, Partial<BookingRecord>>>({});
  const [staffName, setStaffName] = useState("Ar. Hakim Razak");

  useEffect(() => {
    const savedStaff = localStorage.getItem("robeen_staff_name");
    if (savedStaff) {
      setStaffName(savedStaff);
    } else {
      void fetchUsers().then((list) => {
        const firstActiveStaff = list.find((u) => u.role === "staff" && u.active);
        if (firstActiveStaff) setStaffName(firstActiveStaff.name);
      });
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get("created") === "1") setCreatedBanner(true);

    void fetchAppointments().then((dbList) => {
      if (dbList.length > 0) {
        setStaffBookings(dbList);
        return;
      }
      try {
        const list = JSON.parse(localStorage.getItem("robeen_staff_bookings") || "[]");
        if (Array.isArray(list)) setStaffBookings(list);
      } catch {}
    });

    const overrides = getRescheduledMap();
    setRescheduledMap(overrides);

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

    if (overrides["RDS-209"]) {
      nextDate = overrides["RDS-209"].date || nextDate;
      nextTime = overrides["RDS-209"].time || nextTime;
      nextProp = overrides["RDS-209"].property || nextProp;
      nextStatus = overrides["RDS-209"].status || nextStatus;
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
  const rds207 = { ...SAMPLE_STAFF_APPOINTMENTS["RDS-207"], ...(rescheduledMap["RDS-207"] || {}) };
  const rds204 = { ...SAMPLE_STAFF_APPOINTMENTS["RDS-204"], ...(rescheduledMap["RDS-204"] || {}) };
  const rds198 = { ...SAMPLE_STAFF_APPOINTMENTS["RDS-198"], ...(rescheduledMap["RDS-198"] || {}) };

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
          <p className="eyebrow">Centralized Schedule &middot; {staffName}</p>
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
              {rds207.date.toUpperCase()}
            </div>
            <div style={{ fontWeight: 600, margin: "6px 0 4px" }}>
              {rds207.time} &middot; Daniel Lim
            </div>
            <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginBottom: 8 }}>
              Condominium Fit-out
            </div>
            <Link
              href="/staff/appointments/RDS-207"
              className={`status ${STATUS_CLASS[rds207.status] || "status-confirmed"}`}
            >
              {rds207.status} &middot; View &rarr;
            </Link>
          </div>

          <div className="panel-alt" style={{ padding: 14 }}>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--ink-faint)" }}>
              {rds204.date.toUpperCase()}
            </div>
            <div style={{ fontWeight: 600, margin: "6px 0 4px" }}>
              {rds204.time} &middot; Farah Studio
            </div>
            <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginBottom: 8 }}>
              Boutique Showroom
            </div>
            <Link
              href="/staff/appointments/RDS-204"
              className={`status ${STATUS_CLASS[rds204.status] || "status-confirmed"}`}
            >
              {rds204.status} &middot; View &rarr;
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
                  <strong>{rds207.date}</strong>
                  <br />
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 12.5,
                      color: "var(--ink-muted)"
                    }}
                  >
                    {rds207.time}
                  </span>
                </td>
                <td>{rds207.property.replace("House - ", "")}</td>
                <td>
                  <span className={`status ${STATUS_CLASS[rds207.status] || "status-confirmed"}`}>
                    {rds207.status}
                  </span>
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
                  <strong>{rds204.date}</strong>
                  <br />
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 12.5,
                      color: "var(--ink-muted)"
                    }}
                  >
                    {rds204.time}
                  </span>
                </td>
                <td>{rds204.property}</td>
                <td>
                  <span className={`status ${STATUS_CLASS[rds204.status] || "status-confirmed"}`}>
                    {rds204.status}
                  </span>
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
                  <strong>{rds198.date}</strong>
                  <br />
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 12.5,
                      color: "var(--ink-muted)"
                    }}
                  >
                    {rds198.time}
                  </span>
                </td>
                <td>{rds198.property.replace("House - ", "")}</td>
                <td>
                  <span className={`status ${STATUS_CLASS[rds198.status] || "status-completed"}`}>
                    {rds198.status}
                  </span>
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
