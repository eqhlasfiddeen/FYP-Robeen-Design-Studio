"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import {
  BookingRecord,
  SAMPLE_STAFF_APPOINTMENTS,
  STATUS_CLASS,
  getRescheduledMap,
  isStaffBookedId,
  saveRescheduledRecord
} from "@/lib/studio-data";
import {
  autoAssignStaffForBooking,
  fetchAppointmentByRef,
  updateAppointmentStatusRecord
} from "@/lib/supabase/db";

const STAFF_SIDEBAR = [
  { href: "/staff/dashboard", label: "Calendar & Bookings" },
  { href: "/staff/book", label: "Book for Client" },
  { href: "/staff/settings", label: "Availability & Hours" },
  { href: "/staff/profile", label: "Edit Profile" }
];

export default function StaffAppointmentDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "RDS-209";

  const [detail, setDetail] = useState<BookingRecord>(
    SAMPLE_STAFF_APPOINTMENTS[id] || {
      ...SAMPLE_STAFF_APPOINTMENTS["RDS-209"],
      id
    }
  );

  const [notice, setNotice] = useState<{ msg: string; kind: "sage" | "crimson" } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("rescheduled") === "1") {
      setNotice({
        msg: `Appointment #${id} has been rescheduled. Updated slot saved.`,
        kind: "sage"
      });
    }

    const rescheduledOverride = getRescheduledMap()[id];

    void fetchAppointmentByRef(id).then((dbRec) => {
      if (dbRec) {
        setDetail(dbRec);
        return;
      }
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
              ...(rescheduledOverride || {}),
              status: savedStatus || rescheduledOverride?.status || b.status || "Pending"
            }));
            return;
          } catch {}
        }
        setDetail((prev) => ({
          ...prev,
          ...(rescheduledOverride || {}),
          status: savedStatus || rescheduledOverride?.status || prev.status
        }));
      } else {
        let base: BookingRecord | undefined = SAMPLE_STAFF_APPOINTMENTS[id];
        try {
          const staffList: BookingRecord[] = JSON.parse(
            localStorage.getItem("robeen_staff_bookings") || "[]"
          );
          const found = staffList.find((x) => x.id === id);
          if (found) base = found;
        } catch {}

        if (base || rescheduledOverride) {
          setDetail((prev) => ({
            ...prev,
            ...(base || {}),
            ...(rescheduledOverride || {})
          }));
        }
      }
    });
  }, [id]);

  async function handleUpdateStatus(nextStatus: "Confirmed" | "Cancelled", msg: string) {
    let assignedId = detail.assignedStaffId;
    let assignedName = detail.assignedStaffName;

    if (nextStatus === "Confirmed" && !assignedId) {
      const assignment = await autoAssignStaffForBooking({
        date: detail.date,
        time: detail.time,
        consultationType: detail.type,
        propertyType: detail.property,
        locationCoords: detail.locationCoords
      });
      if (assignment.assignedStaff) {
        assignedId = assignment.assignedStaff.id;
        assignedName = assignment.assignedStaff.name;
      }
    }

    setDetail((prev) => ({
      ...prev,
      status: nextStatus,
      ...(assignedId ? { assignedStaffId: assignedId, assignedStaffName: assignedName } : {})
    }));
    await updateAppointmentStatusRecord(id, nextStatus, assignedId);
    if (id === "RDS-209") {
      sessionStorage.setItem("robeen_rds209_status", nextStatus);
    } else {
      try {
        const staffList: BookingRecord[] = JSON.parse(
          localStorage.getItem("robeen_staff_bookings") || "[]"
        );
        const updated = staffList.map((x) =>
          x.id === id
            ? {
                ...x,
                status: nextStatus,
                ...(assignedId ? { assignedStaffId: assignedId, assignedStaffName: assignedName } : {})
              }
            : x
        );
        localStorage.setItem("robeen_staff_bookings", JSON.stringify(updated));
      } catch {}
    }
    saveRescheduledRecord(id, {
      status: nextStatus,
      ...(assignedId ? { assignedStaffId: assignedId, assignedStaffName: assignedName } : {})
    });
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
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className={`status ${STATUS_CLASS[detail.status] || "status-pending"}`}>
              {detail.status}
            </span>
            {isStaffBookedId(detail.id) && (
              <span
                style={{
                  display: "inline-block",
                  padding: "3px 9px",
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.04em",
                  textTransform: "uppercase",
                  borderRadius: 999,
                  background: "var(--accent-soft)",
                  color: "var(--accent)"
                }}
              >
                Staff Booked
              </span>
            )}
          </div>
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
          <Link
            href={`/staff/book?reschedule=${encodeURIComponent(detail.id)}`}
            className="btn btn-secondary btn-sm"
          >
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
            {(detail.status === "Confirmed" || detail.status === "Completed") && (
              <>
                <div className="kv-label">Assigned Designer</div>
                <div>
                  <strong>{detail.assignedStaffName || "Studio Team"}</strong>
                </div>
              </>
            )}
            {detail.type !== "Virtual (Video Call)" && (
              <>
                <div className="kv-label">Location</div>
                <div>{detail.location}</div>
              </>
            )}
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
