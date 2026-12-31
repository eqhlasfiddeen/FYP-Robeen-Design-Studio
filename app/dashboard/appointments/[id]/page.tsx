"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import {
  BookingRecord,
  SAMPLE_CLIENT_APPOINTMENTS,
  STATUS_CLASS
} from "@/lib/studio-data";
import { fetchAppointmentByRef } from "@/lib/supabase/db";

export default function ClientAppointmentDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "RDS-204";
  const [record, setRecord] = useState<BookingRecord>(
    SAMPLE_CLIENT_APPOINTMENTS[id] || SAMPLE_CLIENT_APPOINTMENTS["RDS-204"]
  );

  const [rescheduledBanner, setRescheduledBanner] = useState(false);

  useEffect(() => {
    if (localStorage.getItem("robeen_client_signed_in") !== "true") return;

    const search = new URLSearchParams(window.location.search);
    if (search.get("rescheduled") === "1") {
      setRescheduledBanner(true);
    }

    void fetchAppointmentByRef(id).then((dbRec) => {
      if (dbRec) {
        setRecord(dbRec);
        return;
      }
      if (id === "RDS-209") {
        const raw = sessionStorage.getItem("robeen_new_booking");
        if (raw) {
          try {
            const b: BookingRecord = JSON.parse(raw);
            setRecord({
              ...b,
              id: b.id || "RDS-209",
              duration: b.duration || "1 hour",
              status:
                (sessionStorage.getItem("robeen_rds209_status") as BookingRecord["status"] | null) ||
                b.status ||
                "Pending"
            });
          } catch {}
        }
      } else if (SAMPLE_CLIENT_APPOINTMENTS[id]) {
        let base = SAMPLE_CLIENT_APPOINTMENTS[id];
        try {
          const overrides = JSON.parse(localStorage.getItem("robeen_client_overrides") || "{}");
          if (overrides[id]) {
            base = { ...base, ...overrides[id] };
          }
        } catch {}
        setRecord(base);
      }
    });
  }, [id]);

  const canReschedule = record.status === "Pending" || record.status === "Confirmed";

  return (
    <RoleShell role="client" routeLabel="/dashboard/appointments/[id]" requireClientAuth>
      <main className="container">
        {rescheduledBanner && (
          <div className="notice notice-sage">
            <strong>Appointment rescheduled.</strong> Your updated consultation slot has been
            submitted and is pending studio confirmation.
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
            <p className="eyebrow">Appointment #{record.id}</p>
            <h1 style={{ margin: "0 0 8px", fontSize: 36 }}>{record.property}</h1>
            <span className={`status ${STATUS_CLASS[record.status] || "status-pending"}`}>
              {record.status}
            </span>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/dashboard" className="btn btn-secondary btn-sm">
              &larr; Back to My Appointments
            </Link>
            {canReschedule && (
              <Link href={`/book?reschedule=${record.id}`} className="btn btn-primary btn-sm">
                Reschedule Consultation
              </Link>
            )}
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 24 }}>
          <section className="panel">
            <p className="eyebrow">Schedule &amp; Format</p>
            <h3 style={{ marginBottom: 16 }}>Consultation Details</h3>
            <div className="kv-list">
              <div className="kv-label">Date</div>
              <div>
                <strong>{record.date}</strong>
              </div>
              <div className="kv-label">Duration</div>
              <div>{record.duration}</div>
              <div className="kv-label">Time Slot</div>
              <div style={{ fontFamily: "var(--font-mono)" }}>{record.time}</div>
              <div className="kv-label">Session Type</div>
              <div>{record.type}</div>
              {(record.status === "Confirmed" || record.status === "Completed") &&
                record.assignedStaffName && (
                  <>
                    <div className="kv-label">Assigned Designer</div>
                    <div>
                      <strong>{record.assignedStaffName}</strong>
                    </div>
                  </>
                )}
              {record.type !== "Virtual (Video Call)" && (
                <>
                  <div className="kv-label">Location</div>
                  <div>{record.location}</div>
                </>
              )}
            </div>
          </section>

          <section className="panel">
            <p className="eyebrow">Submitted Brief</p>
            <h3 style={{ marginBottom: 16 }}>Project Specifications</h3>
            <div className="kv-list">
              <div className="kv-label">Property Type</div>
              <div>
                <strong>{record.property}</strong>
              </div>
              <div className="kv-label">Estimated Budget</div>
              <div>{record.budget}</div>
              <div className="kv-label">Renovation Scope</div>
              <div>{record.scope}</div>
            </div>
          </section>
        </div>

        <section className="panel">
          <p className="eyebrow">Your Notes</p>
          <h3 style={{ marginBottom: 10 }}>Design Ideas &amp; Specifics</h3>
          <p style={{ color: "var(--ink-muted)", margin: 0 }}>{record.ideas}</p>

          <div className="divider" style={{ margin: "20px 0" }}></div>

          <p className="eyebrow">Uploaded Attachments</p>
          <h3 style={{ marginBottom: 10, fontSize: 18 }}>Photos, References &amp; Blueprints</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {record.files && record.files.length > 0 ? (
              record.files.map((item, idx) => (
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
      </main>
    </RoleShell>
  );
}
