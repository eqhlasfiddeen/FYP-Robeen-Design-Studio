"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import { BookingRecord, STATUS_CLASS } from "@/lib/studio-data";
import { fetchAppointments, fetchUsers } from "@/lib/supabase/db";

const STAFF_SIDEBAR = [
  { href: "/staff/dashboard", label: "Calendar & Bookings" },
  { href: "/staff/book", label: "Book for Client" },
  { href: "/staff/settings", label: "Availability & Hours" }
];

export default function StaffDashboardPage() {
  const [createdBanner, setCreatedBanner] = useState(false);
  const [staffBookings, setStaffBookings] = useState<BookingRecord[]>([]);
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
      setStaffBookings(dbList);
    });
  }, []);

  const upcomingSessions = staffBookings
    .filter((b) => b.status === "Pending" || b.status === "Confirmed")
    .slice(0, 3);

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
          <h3 style={{ margin: 0 }}>Upcoming Sessions</h3>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--ink-muted)" }}>
            {staffBookings.length} Scheduled Sessions
          </span>
        </div>
        {upcomingSessions.length === 0 ? (
          <p style={{ fontSize: 13.5, color: "var(--ink-muted)", margin: 0 }}>
            No upcoming consultations scheduled.
          </p>
        ) : (
          <div className="grid-3" style={{ gap: 12 }}>
            {upcomingSessions.map((item) => (
              <div key={item.id} className="panel-alt" style={{ padding: 14 }}>
                <div
                  style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--ink-faint)" }}
                >
                  {item.date.toUpperCase()}
                </div>
                <div style={{ fontWeight: 600, margin: "6px 0 4px" }}>
                  {item.time} &middot; {item.clientName || "Client"}
                </div>
                <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginBottom: 8 }}>
                  {item.property.replace("House - ", "")}
                </div>
                <Link
                  href={`/staff/appointments/${item.id}`}
                  className={`status ${STATUS_CLASS[item.status] || "status-pending"}`}
                >
                  {item.status} &middot; {item.status === "Pending" ? "Review" : "View"} &rarr;
                </Link>
              </div>
            ))}
          </div>
        )}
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
              {staffBookings.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    style={{ textAlign: "center", padding: "24px 12px", color: "var(--ink-muted)" }}
                  >
                    No consultation bookings found.
                  </td>
                </tr>
              ) : (
                staffBookings.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>{item.id}</td>
                    <td>
                      <strong>{item.clientName || "Client"}</strong>
                      <br />
                      <span style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                        {item.clientPhone || item.clientEmail || ""}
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
                    <td>{item.property.replace("House - ", "")}</td>
                    <td>
                      <span className={`status ${STATUS_CLASS[item.status] || "status-confirmed"}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <Link
                        href={`/staff/appointments/${item.id}`}
                        className={`btn btn-sm ${
                          item.status === "Pending" ? "btn-primary" : "btn-secondary"
                        }`}
                      >
                        {item.status === "Pending" ? "Review Brief →" : "View Details"}
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </RoleShell>
  );
}
