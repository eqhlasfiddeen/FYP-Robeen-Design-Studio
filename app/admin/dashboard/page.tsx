"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import { getUsersList } from "@/lib/studio-data";

const ADMIN_SIDEBAR = [
  { href: "/admin/dashboard", label: "System Overview" },
  { href: "/admin/availability", label: "Staff Availability" },
  { href: "/admin/users", label: "Users & Roles" },
  { href: "/admin/portfolio", label: "Past Projects" }
];

export default function AdminDashboardPage() {
  const [totalBookings, setTotalBookings] = useState(4);
  const [activeStaff, setActiveStaff] = useState(3);

  useEffect(() => {
    try {
      const staffBookings = JSON.parse(localStorage.getItem("robeen_staff_bookings") || "[]");
      const clientBooking = sessionStorage.getItem("robeen_new_booking");
      setTotalBookings(3 + (clientBooking ? 1 : 0) + staffBookings.length);
    } catch {}

    const users = getUsersList();
    setActiveStaff(users.filter((u) => u.role === "staff" && u.active).length);
  }, []);

  return (
    <RoleShell
      role="admin"
      routeLabel="/admin/dashboard"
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
          <p className="eyebrow">System Oversight</p>
          <h1 style={{ margin: 0, fontSize: 36 }}>Studio Overview</h1>
        </div>
        <Link href="/admin/users" className="btn btn-primary btn-sm">
          Manage Users &amp; Roles &rarr;
        </Link>
      </div>

      <section className="grid-3" style={{ marginBottom: 24 }}>
        <div className="panel" style={{ padding: 20 }}>
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              color: "var(--ink-faint)",
              textTransform: "uppercase"
            }}
          >
            Total Bookings (Dec)
          </div>
          <div style={{ fontFamily: "var(--font-serif)", fontSize: 34, fontWeight: 600, margin: "6px 0 2px" }}>
            {totalBookings}
          </div>
          <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
            Includes client &amp; staff-assisted slots
          </div>
        </div>
        <div className="panel" style={{ padding: 20 }}>
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              color: "var(--ink-faint)",
              textTransform: "uppercase"
            }}
          >
            Confirmed Sessions
          </div>
          <div
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: 34,
              fontWeight: 600,
              margin: "6px 0 2px",
              color: "var(--sage)"
            }}
          >
            2
          </div>
          <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
            Ready for studio consultation
          </div>
        </div>
        <div className="panel" style={{ padding: 20 }}>
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              color: "var(--ink-faint)",
              textTransform: "uppercase"
            }}
          >
            Active Staff Accounts
          </div>
          <div style={{ fontFamily: "var(--font-serif)", fontSize: 34, fontWeight: 600, margin: "6px 0 2px" }}>
            {activeStaff}
          </div>
          <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
            Architects &amp; studio coordinators
          </div>
        </div>
      </section>

      <section className="panel" style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 14 }}>Staff Assignment &amp; Workload</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Staff Member</th>
                <th>Role</th>
                <th>Assigned Sessions (This Week)</th>
                <th>Account Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <strong>Ar. Hakim Razak</strong>
                  <br />
                  <span style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                    Principal Architect
                  </span>
                </td>
                <td>
                  <span className="status status-confirmed">Staff</span>
                </td>
                <td>2 consultations</td>
                <td>
                  <span className="status status-confirmed">Active</span>
                </td>
              </tr>
              <tr>
                <td>
                  <strong>Mei Lin Tan</strong>
                  <br />
                  <span style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                    Senior Interior Designer
                  </span>
                </td>
                <td>
                  <span className="status status-confirmed">Staff</span>
                </td>
                <td>2 consultations</td>
                <td>
                  <span className="status status-confirmed">Active</span>
                </td>
              </tr>
              <tr>
                <td>
                  <strong>Rina Sofea</strong>
                  <br />
                  <span style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
                    Studio Coordinator
                  </span>
                </td>
                <td>
                  <span className="status status-confirmed">Staff</span>
                </td>
                <td>Schedule &amp; intake review</td>
                <td>
                  <span className="status status-confirmed">Active</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h3 style={{ marginBottom: 14 }}>Recent System Activity</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Actor</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ fontFamily: "var(--font-mono)", fontSize: 12.5, color: "var(--ink-muted)" }}>
                  Today, 11:05 AM
                </td>
                <td>Client (Aisyah Rahman)</td>
                <td>Submitted consultation request #RDS-209</td>
              </tr>
              <tr>
                <td style={{ fontFamily: "var(--font-mono)", fontSize: 12.5, color: "var(--ink-muted)" }}>
                  Today, 09:40 AM
                </td>
                <td>Staff (Rina Sofea)</td>
                <td>Updated studio operational hours (Mon&ndash;Sun)</td>
              </tr>
              <tr>
                <td style={{ fontFamily: "var(--font-mono)", fontSize: 12.5, color: "var(--ink-muted)" }}>
                  Yesterday, 04:15 PM
                </td>
                <td>Staff (Ar. Hakim Razak)</td>
                <td>Confirmed booking #RDS-207 (Daniel Lim)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </RoleShell>
  );
}
