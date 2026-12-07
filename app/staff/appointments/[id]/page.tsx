"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import { BookingRecord, STATUS_CLASS } from "@/lib/studio-data";

const STAFF_SIDEBAR = [
  { href: "/staff/dashboard", label: "Calendar & Bookings" },
  { href: "/staff/book", label: "Book for Client" },
  { href: "/staff/settings", label: "Availability & Hours" }
];

export default function StaffAppointmentDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "RDS-209";

  const [detail, setDetail] = useState<BookingRecord>({
    id,
    clientName: "Aisyah Rahman",
    clientEmail: "aisyah.rahman@example.com",
    clientPhone: "+60 12-345 6789",
    date: "Tue, 8 Dec 2026",
    duration: "1 hour",
    time: "11:00 AM",
    type: "Face-to-Face",
    location: "Robeen Design Studio, KL",
    property: "Semi-Detached House",
    budget: "RM 150,000 - RM 300,000",
    scope: "Full ground floor reconfiguration, dry/wet kitchen, and master suite carpentry",
    ideas:
      "Warm minimalist palette with natural limewash walls, fluted oak cabinetry, and maximized natural daylight toward the courtyard. Looking for durable stone countertops suitable for heavy daily cooking.",
    files: [],
    status: "Pending"
  });

  const [notice, setNotice] = useState<{ msg: string; kind: "sage" | "crimson" } | null>(null);

  useEffect(() => {
    if (id === "RDS-209") {
      const raw = sessionStorage.getItem("robeen_new_booking");
      const savedStatus = sessionStorage.getItem("robeen_rds209_status") as
        | BookingRecord["status"]
        | null;
      if (raw) {
        try {
          const b: BookingRecord = JSON.parse(raw);
          setDetail((prev) => ({
            ...prev,
            ...b,
            status: savedStatus || b.status || "Pending"
          }));
        } catch {}
      } else if (savedStatus) {
        setDetail((prev) => ({ ...prev, status: savedStatus }));
      }
    } else {
      try {
        const staffList: BookingRecord[] = JSON.parse(
          localStorage.getItem("robeen_staff_bookings") || "[]"
        );
        const found = staffList.find((x) => x.id === id);
        if (found) setDetail(found);
      } catch {}
    }
  }, [id]);

  function handleUpdateStatus(nextStatus: "Confirmed" | "Cancelled", msg: string) {
    setDetail((prev) => ({ ...prev, status: nextStatus }));
    if (id === "RDS-209") {
      sessionStorage.setItem("robeen_rds209_status", nextStatus);
    } else {
      try {
        const staffList: BookingRecord[] = JSON.parse(
          localStorage.getItem("robeen_staff_bookings") || "[]"
        );
        const updated = staffList.map((x) => (x.id === id ? { ...x, status: nextStatus } : x));
        localStorage.setItem("robeen_staff_bookings", JSON.stringify(updated));
      } catch {}
    }
    setNotice({ msg, kind: nextStatus === "Cancelled" ? "crimson" : "sage" });
  }

  return (
    <RoleShell
      role="staff"
      routeLabel="/staff/appointments/[id]"
      sidebarTitle="Staff Menu"
      sidebarLinks={STAFF_SIDEBAR}
    >
      {notice && (
        <div className={`notice ${notice.kind === "crimson" ? "notice-crimson" : "notice-sage"}`}>
          {notice.msg}
        </div>
      )}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 16,
          marginBottom: 24
        }}
      >
        <div>
          <p className="eyebrow">Appointment #{detail.id} &middot; Pre-Consultation Brief</p>
          <h1 style={{ margin: "0 0 8px", fontSize: 36 }}>
            {detail.clientName || "Aisyah Rahman"}
          </h1>
          <span className={`status ${STATUS_CLASS[detail.status] || "status-pending"}`}>
            {detail.status}
          </span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <button
            type="button"
            className="btn btn-sage btn-sm"
            onClick={() =>
              handleUpdateStatus(
                "Confirmed",
                "Appointment confirmed. Email/SMS confirmation sent to client."
              )
            }
          >
            Confirm Booking
          </button>
          <Link href="/staff/book" className="btn btn-secondary btn-sm">
            Reschedule Slot
          </Link>
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() =>
              handleUpdateStatus("Cancelled", "Appointment cancelled and slot unlocked.")
            }
          >
            Cancel Booking
          </button>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        <section className="panel">
          <p className="eyebrow">Schedule &amp; Client Contact</p>
          <h3 style={{ marginBottom: 16 }}>Appointment Details</h3>
          <div className="kv-list">
            <div className="kv-label">Date</div>
            <div>
              <strong>{detail.date}</strong>
            </div>
            <div className="kv-label">Duration</div>
            <div>{detail.duration || "1 hour"}</div>
            <div className="kv-label">Time Slot</div>
            <div style={{ fontFamily: "var(--font-mono)" }}>{detail.time}</div>
            <div className="kv-label">Session Type</div>
            <div>{detail.type}</div>
            <div className="kv-label">Location</div>
            <div>{detail.location}</div>
            <div className="kv-label">Client Email</div>
            <div>{detail.clientEmail || "aisyah.rahman@example.com"}</div>
            <div className="kv-label">Phone Number</div>
            <div>{detail.clientPhone || "+60 12-345 6789"}</div>
          </div>
        </section>

        <section className="panel">
          <p className="eyebrow">Client Brief</p>
          <h3 style={{ marginBottom: 16 }}>Project Specifications</h3>
          <div className="kv-list">
            <div className="kv-label">Property Type</div>
            <div>
              <strong>{detail.property}</strong>
            </div>
            <div className="kv-label">Estimated Budget</div>
            <div>{detail.budget}</div>
            <div className="kv-label">Renovation Scope</div>
            <div>{detail.scope}</div>
          </div>
        </section>
      </div>

      <section className="panel">
        <p className="eyebrow">Client Notes</p>
        <h3 style={{ marginBottom: 10 }}>Design Ideas &amp; Specifics</h3>
        <p style={{ color: "var(--ink-muted)", margin: 0 }}>{detail.ideas}</p>

        <div className="divider" style={{ margin: "20px 0" }}></div>

        <p className="eyebrow">Attached Files</p>
        <h3 style={{ marginBottom: 10, fontSize: 18 }}>Photos, References &amp; Blueprints</h3>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {detail.files && detail.files.length > 0 ? (
            detail.files.map((item, idx) => (
              <div
                key={`${item.name}-${idx}`}
                style={{
                  border: "1px solid var(--border)",
                  background: "var(--bg)",
                  borderRadius: 4,
                  padding: "10px 12px",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  maxWidth: 260
                }}
              >
                {item.dataUrl && (
                  <img
                    src={item.dataUrl}
                    alt={item.name}
                    style={{
                      width: 48,
                      height: 48,
                      objectFit: "cover",
                      borderRadius: 3,
                      border: "1px solid var(--border)",
                      flexShrink: 0
                    }}
                  />
                )}
                <div style={{ minWidth: 0, fontSize: 13 }}>
                  <div
                    style={{
                      fontWeight: 600,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis"
                    }}
                  >
                    {item.name}
                  </div>
                  {item.sizeKb && (
                    <div
                      style={{
                        fontSize: 11.5,
                        color: "var(--ink-faint)",
                        fontFamily: "var(--font-mono)"
                      }}
                    >
                      {item.sizeKb} KB
                    </div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <span style={{ fontSize: 13.5, color: "var(--ink-faint)" }}>
              No reference files attached.
            </span>
          )}
        </div>
      </section>
    </RoleShell>
  );
}
