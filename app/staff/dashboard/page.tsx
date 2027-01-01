"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import {
  BookingRecord,
  SAMPLE_STAFF_APPOINTMENTS,
  STATUS_CLASS,
  getRescheduledMap,
  isStaffBookedId
} from "@/lib/studio-data";
import { fetchAppointments, fetchUsers } from "@/lib/supabase/db";

const STAFF_SIDEBAR = [
  { href: "/staff/dashboard", label: "Calendar & Bookings" },
  { href: "/staff/book", label: "Book for Client" },
  { href: "/staff/settings", label: "Availability & Hours" },
  { href: "/staff/profile", label: "Edit Profile" }
];

function parseBookingDateTime(dateStr: string, timeStr: string): number {
  const combined = `${dateStr} ${timeStr}`.trim();
  const parsed = Date.parse(combined);
  if (!Number.isNaN(parsed)) return parsed;
  const dateOnly = Date.parse(dateStr);
  return Number.isNaN(dateOnly) ? 0 : dateOnly;
}

export default function StaffDashboardPage() {
  const [createdBanner, setCreatedBanner] = useState(false);
  const [staffBookings, setStaffBookings] = useState<BookingRecord[]>([]);
  const [staffName, setStaffName] = useState("Ar. Hakim Razak");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateSort, setDateSort] = useState<"oldest" | "latest">("oldest");
  const [propertyFilter, setPropertyFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | BookingRecord["status"]>("all");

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
      const overrides = getRescheduledMap();
      const merged = [...dbList];
      const existingIds = new Set(merged.map((b) => b.id));

      try {
        const localStaff: BookingRecord[] = JSON.parse(
          localStorage.getItem("robeen_staff_bookings") || "[]"
        );
        localStaff.forEach((b) => {
          if (!existingIds.has(b.id)) {
            merged.push(overrides[b.id] ? { ...b, ...overrides[b.id] } : b);
            existingIds.add(b.id);
          }
        });
      } catch {}

      (["RDS-STF-001", "RDS-STF-002"] as const).forEach((sampleId) => {
        const sample = SAMPLE_STAFF_APPOINTMENTS[sampleId];
        if (sample && !existingIds.has(sample.id)) {
          merged.push(overrides[sample.id] ? { ...sample, ...overrides[sample.id] } : sample);
          existingIds.add(sample.id);
        }
      });

      setStaffBookings(merged);
    });

    const handleStaffSwitch = () => {
      const updated = localStorage.getItem("robeen_staff_name");
      if (updated) setStaffName(updated);
    };
    window.addEventListener("robeen-staff-switched", handleStaffSwitch);
    return () => window.removeEventListener("robeen-staff-switched", handleStaffSwitch);
  }, []);

  const assignedUpcoming = staffBookings
    .filter(
      (b) =>
        (b.status === "Pending" || b.status === "Confirmed") &&
        Boolean(b.assignedStaffName) &&
        b.assignedStaffName!.trim().toLowerCase() === staffName.trim().toLowerCase()
    )
    .sort(
      (a, b) =>
        parseBookingDateTime(a.date, a.time) - parseBookingDateTime(b.date, b.time)
    );

  const upcomingSessions = assignedUpcoming.slice(0, 3);

  const uniqueProperties = Array.from(
    new Set(staffBookings.map((b) => b.property.replace("House - ", "")).filter(Boolean))
  );

  const q = searchQuery.trim().toLowerCase();
  const filteredBookings = staffBookings
    .filter((item) => {
      const cleanProp = item.property.replace("House - ", "");
      const matchesQuery =
        !q ||
        item.id.toLowerCase().includes(q) ||
        (item.clientName || "").toLowerCase().includes(q) ||
        (item.clientPhone || "").toLowerCase().includes(q) ||
        (item.clientEmail || "").toLowerCase().includes(q) ||
        (item.assignedStaffName || "").toLowerCase().includes(q) ||
        item.date.toLowerCase().includes(q) ||
        item.time.toLowerCase().includes(q) ||
        cleanProp.toLowerCase().includes(q);
      const matchesProperty = propertyFilter === "all" || cleanProp === propertyFilter;
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      return matchesQuery && matchesProperty && matchesStatus;
    })
    .sort((a, b) => {
      const timeA = parseBookingDateTime(a.date, a.time);
      const timeB = parseBookingDateTime(b.date, b.time);
      return dateSort === "oldest" ? timeA - timeB : timeB - timeA;
    });

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    dateSort !== "oldest" ||
    propertyFilter !== "all" ||
    statusFilter !== "all";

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
            {assignedUpcoming.length} Assigned to {staffName}
          </span>
        </div>
        {upcomingSessions.length === 0 ? (
          <p style={{ fontSize: 13.5, color: "var(--ink-muted)", margin: 0 }}>
            All caught up! You don&apos;t have any upcoming sessions right now.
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
                <div style={{ fontSize: 12.5, color: "var(--ink-muted)", marginBottom: 4 }}>
                  {item.property.replace("House - ", "")}
                </div>
                {(item.status === "Confirmed" || item.status === "Completed") &&
                  item.assignedStaffName && (
                    <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 8 }}>
                      Assigned: {item.assignedStaffName}
                    </div>
                  )}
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
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            marginBottom: 16
          }}
        >
          <h3 style={{ margin: 0 }}>All Consultation Requests</h3>
          <span style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
            Showing {filteredBookings.length} of {staffBookings.length} bookings
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 12,
            alignItems: "end",
            marginBottom: 18
          }}
        >
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="sb_search">Search (ID, Client, Time, Property)</label>
            <input
              id="sb_search"
              type="text"
              placeholder="e.g., RDS-001, Aisyah, 11:00 AM..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="sb_sort_date">Sort by Date</label>
            <select
              id="sb_sort_date"
              value={dateSort}
              onChange={(e) => setDateSort(e.target.value as "oldest" | "latest")}
            >
              <option value="oldest">Oldest to Latest</option>
              <option value="latest">Latest to Oldest</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="sb_filter_property">Property Type</label>
            <select
              id="sb_filter_property"
              value={propertyFilter}
              onChange={(e) => setPropertyFilter(e.target.value)}
            >
              <option value="all">All Property Types</option>
              {uniqueProperties.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="sb_filter_status">Status</label>
            <div style={{ display: "flex", gap: 8 }}>
              <select
                id="sb_filter_status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "all" | BookingRecord["status"])
                }
              >
                <option value="all">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
              {hasActiveFilters && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setSearchQuery("");
                    setDateSort("oldest");
                    setPropertyFilter("all");
                    setStatusFilter("all");
                  }}
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Client</th>
                <th>Date &amp; Time</th>
                <th>Property Type</th>
                <th>Status</th>
                <th>Assigned Staff</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{ textAlign: "center", padding: "24px 12px", color: "var(--ink-muted)" }}
                  >
                    {staffBookings.length === 0
                      ? "No consultation bookings found."
                      : "No bookings match your search or filters."}
                  </td>
                </tr>
              ) : (
                filteredBookings.map((item) => {
                  const isMine =
                    Boolean(item.assignedStaffName) &&
                    item.assignedStaffName!.trim().toLowerCase() === staffName.trim().toLowerCase();
                  return (
                    <tr
                      key={item.id}
                      style={
                        isMine
                          ? {
                              background: "var(--accent-soft)",
                              boxShadow: "inset 3px 0 0 var(--accent)"
                            }
                          : undefined
                      }
                    >
                      <td style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>
                        <div>{item.id}</div>
                        {isStaffBookedId(item.id) && (
                          <span
                            style={{
                              display: "inline-block",
                              marginTop: 4,
                              padding: "1px 6px",
                              fontSize: 10,
                              fontWeight: 600,
                              letterSpacing: "0.04em",
                              textTransform: "uppercase",
                              borderRadius: 4,
                              background: "var(--accent-soft)",
                              color: "var(--accent)",
                              fontFamily: "var(--font-sans)"
                            }}
                          >
                            Staff Booked
                          </span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <strong>{item.clientName || "Client"}</strong>
                          {isMine && (
                            <span
                              style={{
                                display: "inline-block",
                                padding: "2px 8px",
                                fontSize: 10.5,
                                fontWeight: 700,
                                letterSpacing: "0.04em",
                                textTransform: "uppercase",
                                borderRadius: "var(--radius-pill)",
                                background: "var(--accent)",
                                color: "#FFFFFF"
                              }}
                            >
                              Your Client
                            </span>
                          )}
                        </div>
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
                      <td style={{ fontSize: 13 }}>
                        {(item.status === "Confirmed" || item.status === "Completed") &&
                        item.assignedStaffName ? (
                          <strong>{item.assignedStaffName}</strong>
                        ) : (
                          <span style={{ color: "var(--ink-faint)" }}>&mdash;</span>
                        )}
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </RoleShell>
  );
}
