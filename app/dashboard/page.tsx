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

export default function ClientDashboardPage() {
  const router = useRouter();
  const [justBooked, setJustBooked] = useState(false);
  const [bookedRef, setBookedRef] = useState("RDS-209");
  const [newBooking, setNewBooking] = useState<BookingRecord | null>(null);
  const [guestBookings, setGuestBookings] = useState<BookingRecord[]>([]);
  const [lookupInput, setLookupInput] = useState("");
  const [activeLookup, setActiveLookup] = useState("");

  const [sample204, setSample204] = useState<BookingRecord>(SAMPLE_CLIENT_APPOINTMENTS["RDS-204"]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const refParam = params.get("ref");
    if (refParam) {
      setBookedRef(refParam);
      if (params.get("booked") !== "1") {
        setLookupInput(refParam);
        setActiveLookup(refParam);
      }
    }

    const raw = sessionStorage.getItem("robeen_new_booking");
    if (params.get("booked") === "1" && raw) {
      setJustBooked(true);
    }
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
      const savedGuests = localStorage.getItem("robeen_guest_bookings");
      if (savedGuests) {
        const list = JSON.parse(savedGuests) as BookingRecord[];
        setGuestBookings(list);
      }
    } catch {}

    try {
      const overrides = JSON.parse(localStorage.getItem("robeen_client_overrides") || "{}");
      if (overrides["RDS-204"]) {
        setSample204({ ...SAMPLE_CLIENT_APPOINTMENTS["RDS-204"], ...overrides["RDS-204"] });
      }
    } catch {}
  }, []);

  const mergedUpcomingMap = new Map<string, BookingRecord>();
  if (newBooking) mergedUpcomingMap.set(newBooking.id, newBooking);
  for (const gb of guestBookings) {
    if (!mergedUpcomingMap.has(gb.id)) mergedUpcomingMap.set(gb.id, gb);
  }
  mergedUpcomingMap.set(sample204.id, sample204);

  const allUpcomingRows = Array.from(mergedUpcomingMap.values());
  const allPastRows: BookingRecord[] = [
    SAMPLE_CLIENT_APPOINTMENTS["RDS-178"],
    SAMPLE_CLIENT_APPOINTMENTS["RDS-151"]
  ];

  function matchesLookup(row: BookingRecord, q: string) {
    if (!q) return true;
    const needle = q.trim().toLowerCase();
    const normalizedPhone = needle.replace(/[^0-9]/g, "");
    const rowPhone = (row.clientPhone || "").replace(/[^0-9]/g, "");
    return (
      row.id.toLowerCase().includes(needle) ||
      (row.clientEmail || "").toLowerCase().includes(needle) ||
      (row.clientName || "").toLowerCase().includes(needle) ||
      (normalizedPhone.length >= 4 && rowPhone.includes(normalizedPhone))
    );
  }

  const upcomingRows = allUpcomingRows.filter((row) => matchesLookup(row, activeLookup));
  const pastRows = allPastRows.filter((row) => matchesLookup(row, activeLookup));

  function handleBookClick(_e: React.MouseEvent<HTMLAnchorElement>) {
    // Guest booking enabled: proceed directly to /book
  }

  return (
    <RoleShell role="client" routeLabel="/dashboard">
      <main className="container">
        {justBooked && (
          <div className="notice notice-sage">
            <strong>Consultation request submitted (Ref: {bookedRef}).</strong> Save your Booking ID{" "}
            <code>{bookedRef}</code> or use your phone number / email below anytime to check your
            appointment status or reschedule.
          </div>
        )}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 16,
            marginBottom: 20
          }}
        >
          <div>
            <p className="eyebrow">Client Appointments</p>
            <h1 style={{ margin: 0 }}>My Consultations</h1>
          </div>
          <Link href="/book" onClick={handleBookClick} className="btn btn-primary">
            Book Another Consultation &rarr;
          </Link>
        </div>

        <section className="panel" style={{ marginBottom: 24, padding: "16px 20px" }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setActiveLookup(lookupInput.trim());
            }}
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              alignItems: "flex-end"
            }}
          >
            <div className="form-group" style={{ flex: "1 1 280px", marginBottom: 0 }}>
              <label htmlFor="appointment_lookup">
                Find My Appointments (No Login Required)
              </label>
              <input
                id="appointment_lookup"
                type="text"
                placeholder="Enter Booking ID (e.g., RDS-209), Phone Number, or Email..."
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-sm">
              Find Appointment
            </button>
            {activeLookup && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setLookupInput("");
                  setActiveLookup("");
                }}
              >
                Show All
              </button>
            )}
          </form>
        </section>

        <section className="panel" style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: 24, marginBottom: 16 }}>Upcoming Appointments</h2>
          <div className="table-wrap">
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
                {upcomingRows.map((row) => {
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
                      </td>
                      <td>{row.budget}</td>
                      <td>
                        <span className={`status ${STATUS_CLASS[row.status] || "status-pending"}`}>
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <h2 style={{ fontSize: 24, marginBottom: 16 }}>Past Appointments</h2>
          <div className="table-wrap">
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
                {pastRows.map((row) => (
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
                    </td>
                    <td>{row.budget}</td>
                    <td>
                      <span className={`status ${STATUS_CLASS[row.status] || "status-completed"}`}>
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </RoleShell>
  );
}
