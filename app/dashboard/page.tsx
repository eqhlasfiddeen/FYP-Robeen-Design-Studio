"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import {
  BookingRecord,
  SAMPLE_CLIENT_APPOINTMENTS,
  STATUS_CLASS
} from "@/lib/studio-data";
import { fetchAppointments } from "@/lib/supabase/db";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export default function ClientDashboardPage() {
  const router = useRouter();
  const [justBooked, setJustBooked] = useState(false);
  const [newBooking, setNewBooking] = useState<BookingRecord | null>(null);
  const [dbBookings, setDbBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [sample204, setSample204] = useState<BookingRecord>(SAMPLE_CLIENT_APPOINTMENTS["RDS-204"]);

  useEffect(() => {
    if (localStorage.getItem("robeen_client_signed_in") !== "true") return;

    const params = new URLSearchParams(window.location.search);
    const raw = sessionStorage.getItem("robeen_new_booking");
    if (params.get("booked") === "1" && raw) {
      setJustBooked(true);
    }
    const loadClientAppointments = () => {
      setLoading(true);
      const clientEmail = localStorage.getItem("robeen_client_email") || undefined;
      void fetchAppointments(clientEmail ? { clientEmail } : undefined).then((rows) => {
        setDbBookings(rows);
        setLoading(false);
      });
    };
    loadClientAppointments();

    window.addEventListener("robeen-client-switched", loadClientAppointments);
    if (raw) {
      try {
        const parsed: BookingRecord = JSON.parse(raw);
        const latestStatus =
          (sessionStorage.getItem("robeen_rds209_status") as BookingRecord["status"] | null) ||
          parsed.status ||
          "Pending";
        setNewBooking({ ...parsed, status: latestStatus });
      } catch {}
    }
    try {
      const overrides = JSON.parse(localStorage.getItem("robeen_client_overrides") || "{}");
      if (overrides["RDS-204"]) {
        setSample204({ ...SAMPLE_CLIENT_APPOINTMENTS["RDS-204"], ...overrides["RDS-204"] });
      }
    } catch {}
    return () => window.removeEventListener("robeen-client-switched", loadClientAppointments);
  }, []);

  const useDb = isSupabaseConfigured();

  const upcomingRows: BookingRecord[] = useDb
    ? dbBookings.filter((b) => b.status === "Pending" || b.status === "Confirmed")
    : dbBookings.length > 0
      ? dbBookings.filter((b) => b.status === "Pending" || b.status === "Confirmed")
      : [...(newBooking ? [newBooking] : []), sample204];

  const pastRows: BookingRecord[] = useDb
    ? dbBookings.filter((b) => b.status === "Completed" || b.status === "Cancelled")
    : dbBookings.length > 0
      ? dbBookings.filter((b) => b.status === "Completed" || b.status === "Cancelled")
      : [SAMPLE_CLIENT_APPOINTMENTS["RDS-178"], SAMPLE_CLIENT_APPOINTMENTS["RDS-151"]];

  function handleBookClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (localStorage.getItem("robeen_client_signed_in") !== "true") {
      e.preventDefault();
      router.push("/login?next=/book");
    }
  }

  return (
    <RoleShell role="client" routeLabel="/dashboard" requireClientAuth>
      <main className="container">
        {justBooked && (
          <div className="notice notice-sage">
            <strong>Consultation request submitted.</strong> Your slot is reserved and a confirmation
            alert has been triggered. Our studio team will confirm shortly.
          </div>
        )}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 16,
            marginBottom: 28
          }}
        >
          <div>
            <p className="eyebrow">Client Dashboard</p>
            <h1 style={{ margin: 0 }}>My Consultations</h1>
          </div>
          <Link href="/book" onClick={handleBookClick} className="btn btn-primary">
            Book Another Consultation &rarr;
          </Link>
        </div>

        <section className="panel" style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: 24, marginBottom: 16 }}>Upcoming Appointments</h2>
          {loading ? (
            <p style={{ fontSize: 14, color: "var(--ink-muted)", margin: 0 }}>
              Loading your upcoming appointments...
            </p>
          ) : (
            <div className="table-wrap rds-data-fade">
              <table>
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Date &amp; Time</th>
                    <th>Property &amp; Scope</th>
                    <th>Est. Budget</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {upcomingRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        style={{ textAlign: "center", padding: "24px 12px", color: "var(--ink-muted)" }}
                      >
                        No upcoming appointments.
                      </td>
                    </tr>
                  ) : (
                    upcomingRows.map((row) => {
                      const meta = [row.type, row.location].filter(Boolean).join(" · ");
                      return (
                        <tr
                          key={row.id}
                          className="clickable-row"
                          onClick={() => router.push(`/dashboard/appointments/${row.id}`)}
                        >
                          <td style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>{row.id}</td>
                          <td>
                            <strong>{row.date}</strong>
                            <br />
                            <span
                              style={{
                                fontFamily: "var(--font-mono)",
                                fontSize: 12.5,
                                color: "var(--ink-muted)"
                              }}
                            >
                              {row.time}
                            </span>
                          </td>
                          <td>
                            <strong>{row.property}</strong>
                            <br />
                            <span style={{ color: "var(--ink-muted)", fontSize: 13 }}>{row.scope}</span>
                            {meta && (
                              <>
                                <br />
                                <span style={{ fontSize: 12, color: "var(--ink-faint)" }}>{meta}</span>
                              </>
                            )}
                            {(row.status === "Confirmed" || row.status === "Completed") &&
                              row.assignedStaffName && (
                                <>
                                  <br />
                                  <span style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)" }}>
                                    Assigned: {row.assignedStaffName}
                                  </span>
                                </>
                              )}
                          </td>
                          <td>{row.budget}</td>
                          <td>
                            <span className={`status ${STATUS_CLASS[row.status] || "status-pending"}`}>
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel">
          <h2 style={{ fontSize: 24, marginBottom: 16 }}>Past Appointments</h2>
          {loading ? (
            <p style={{ fontSize: 14, color: "var(--ink-muted)", margin: 0 }}>
              Loading your past appointments...
            </p>
          ) : (
            <div className="table-wrap rds-data-fade">
              <table>
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Date &amp; Time</th>
                    <th>Property &amp; Scope</th>
                    <th>Est. Budget</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {pastRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        style={{ textAlign: "center", padding: "24px 12px", color: "var(--ink-muted)" }}
                      >
                        No past appointments.
                      </td>
                    </tr>
                  ) : (
                    pastRows.map((row) => (
                      <tr
                        key={row.id}
                        className="clickable-row"
                        onClick={() => router.push(`/dashboard/appointments/${row.id}`)}
                      >
                        <td style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>{row.id}</td>
                        <td>
                          <strong>{row.date}</strong>
                          <br />
                          <span
                            style={{
                              fontFamily: "var(--font-mono)",
                              fontSize: 12.5,
                              color: "var(--ink-muted)"
                            }}
                          >
                            {row.time}
                          </span>
                        </td>
                        <td>
                          <strong>{row.property}</strong>
                          <br />
                          <span style={{ color: "var(--ink-muted)", fontSize: 13 }}>{row.scope}</span>
                          {(row.status === "Confirmed" || row.status === "Completed") &&
                            row.assignedStaffName && (
                              <>
                                <br />
                                <span style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)" }}>
                                  Assigned: {row.assignedStaffName}
                                </span>
                              </>
                            )}
                        </td>
                        <td>{row.budget}</td>
                        <td>
                          <span className={`status ${STATUS_CLASS[row.status] || "status-completed"}`}>
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </RoleShell>
  );
}
