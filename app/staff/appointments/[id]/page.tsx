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
  updateAppointmentFullRecord,
  updateAppointmentStatusRecord
} from "@/lib/supabase/db";

const HOUSE_TYPE_OPTIONS = [
  "Terrace / Link House",
  "Semi-Detached House",
  "Condominium / Apartment",
  "Bungalow / Detached",
  "Cluster House"
];

function EditPencilIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
    </svg>
  );
}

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

  const [loadedFromDb, setLoadedFromDb] = useState(false);

  const [editingSpecs, setEditingSpecs] = useState(false);
  const [savingSpecs, setSavingSpecs] = useState(false);
  const [draftPropertyType, setDraftPropertyType] = useState("");
  const [draftHouseType, setDraftHouseType] = useState("");
  const [draftOtherHouseType, setDraftOtherHouseType] = useState("");
  const [draftOtherProperty, setDraftOtherProperty] = useState("");
  const [draftBudgetAmount, setDraftBudgetAmount] = useState(150000);
  const [draftScope, setDraftScope] = useState("");
  const [specsError, setSpecsError] = useState("");

  const [editingIdeas, setEditingIdeas] = useState(false);
  const [savingIdeas, setSavingIdeas] = useState(false);
  const [draftIdeas, setDraftIdeas] = useState("");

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
        setLoadedFromDb(true);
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

  function syncLocalBookingPatch(patch: Partial<BookingRecord>) {
    setDetail((prev) => ({ ...prev, ...patch }));
    saveRescheduledRecord(id, patch);

    if (id === "RDS-209") {
      try {
        const raw = sessionStorage.getItem("robeen_new_booking");
        if (raw) {
          const parsed = JSON.parse(raw) as BookingRecord;
          sessionStorage.setItem("robeen_new_booking", JSON.stringify({ ...parsed, ...patch }));
        }
      } catch {}
    }

    try {
      const staffList: BookingRecord[] = JSON.parse(
        localStorage.getItem("robeen_staff_bookings") || "[]"
      );
      if (staffList.some((x) => x.id === id)) {
        const updated = staffList.map((x) => (x.id === id ? { ...x, ...patch } : x));
        localStorage.setItem("robeen_staff_bookings", JSON.stringify(updated));
      }
    } catch {}

    try {
      const clientOverrides = JSON.parse(
        localStorage.getItem("robeen_client_overrides") || "{}"
      ) as Record<string, Partial<BookingRecord>>;
      clientOverrides[id] = { ...(clientOverrides[id] || {}), ...patch };
      localStorage.setItem("robeen_client_overrides", JSON.stringify(clientOverrides));
    } catch {}
  }

  function openSpecsEditor() {
    const rawProp = detail.property || "";
    if (rawProp.startsWith("House - ")) {
      const parsedHouse = rawProp.replace("House - ", "");
      setDraftPropertyType("House");
      if (HOUSE_TYPE_OPTIONS.includes(parsedHouse)) {
        setDraftHouseType(parsedHouse);
        setDraftOtherHouseType("");
      } else {
        setDraftHouseType("Others");
        setDraftOtherHouseType(parsedHouse);
      }
      setDraftOtherProperty("");
    } else if (
      rawProp === "Boutique / Retail Space" ||
      rawProp === "Office / Studio" ||
      rawProp === "House"
    ) {
      setDraftPropertyType(rawProp);
      setDraftHouseType("");
      setDraftOtherHouseType("");
      setDraftOtherProperty("");
    } else if (rawProp) {
      setDraftPropertyType("Other");
      setDraftOtherProperty(rawProp);
      setDraftHouseType("");
      setDraftOtherHouseType("");
    } else {
      setDraftPropertyType("");
      setDraftHouseType("");
      setDraftOtherHouseType("");
      setDraftOtherProperty("");
    }

    const matchNum = (detail.budget || "").match(/[\d,]+/);
    if (matchNum) {
      const parsedNum = Number(matchNum[0].replace(/,/g, ""));
      if (!Number.isNaN(parsedNum) && parsedNum > 0) {
        const snapped = Math.min(
          1000000,
          Math.max(50000, Math.round(parsedNum / 50000) * 50000)
        );
        setDraftBudgetAmount(snapped);
      } else {
        setDraftBudgetAmount(150000);
      }
    } else {
      setDraftBudgetAmount(150000);
    }

    setDraftScope(detail.scope || "");
    setSpecsError("");
    setEditingSpecs(true);
  }

  async function handleSaveSpecs(e: React.FormEvent) {
    e.preventDefault();
    if (!draftPropertyType) {
      setSpecsError("Please select a property type.");
      return;
    }
    let resolvedProperty = draftPropertyType;
    if (draftPropertyType === "House") {
      if (!draftHouseType) {
        setSpecsError("Please select the type of house.");
        return;
      }
      const resolvedHouse =
        draftHouseType === "Others" ? draftOtherHouseType.trim() : draftHouseType;
      if (!resolvedHouse) {
        setSpecsError("Please specify the type of house.");
        return;
      }
      resolvedProperty = `House - ${resolvedHouse}`;
    } else if (draftPropertyType === "Other") {
      const customProp = draftOtherProperty.trim();
      if (!customProp) {
        setSpecsError("Please specify the property type.");
        return;
      }
      resolvedProperty = customProp;
    }

    const cleanScope = draftScope.trim();
    if (!cleanScope) {
      setSpecsError("Please enter the renovation scope.");
      return;
    }

    setSpecsError("");
    setSavingSpecs(true);

    const patch: Partial<BookingRecord> = {
      property: resolvedProperty,
      budget: `RM ${draftBudgetAmount.toLocaleString("en-MY")}`,
      scope: cleanScope
    };

    const savedDb = await updateAppointmentFullRecord(id, patch);
    if (loadedFromDb && !savedDb) {
      setSavingSpecs(false);
      setSpecsError("Could not save changes to the database. Please try again.");
      return;
    }
    syncLocalBookingPatch(patch);

    setSavingSpecs(false);
    setEditingSpecs(false);
    setNotice({
      msg: `Project specifications for #${id} updated.`,
      kind: "sage"
    });
  }

  function openIdeasEditor() {
    setDraftIdeas(detail.ideas || "");
    setEditingIdeas(true);
  }

  async function handleSaveIdeas(e: React.FormEvent) {
    e.preventDefault();
    setSavingIdeas(true);

    const patch: Partial<BookingRecord> = {
      ideas: draftIdeas.trim()
    };

    const savedDb = await updateAppointmentFullRecord(id, patch);
    if (loadedFromDb && !savedDb) {
      setSavingIdeas(false);
      setNotice({
        msg: "Could not save design notes to the database. Please try again.",
        kind: "crimson"
      });
      return;
    }
    syncLocalBookingPatch(patch);

    setSavingIdeas(false);
    setEditingIdeas(false);
    setNotice({
      msg: `Design ideas & specifics for #${id} updated.`,
      kind: "sage"
    });
  }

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

    const statusPatch: Partial<BookingRecord> = {
      status: nextStatus,
      ...(assignedId ? { assignedStaffId: assignedId, assignedStaffName: assignedName } : {})
    };
    await updateAppointmentStatusRecord(id, nextStatus, assignedId);
    if (id === "RDS-209") {
      sessionStorage.setItem("robeen_rds209_status", nextStatus);
    }
    syncLocalBookingPatch(statusPatch);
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
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: 12,
              marginBottom: 16
            }}
          >
            <div>
              <p className="eyebrow">Client Brief</p>
              <h3 style={{ margin: 0 }}>Project Specifications</h3>
            </div>
            {!editingSpecs && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={openSpecsEditor}
              >
                <EditPencilIcon />
                Edit
              </button>
            )}
          </div>

          {!editingSpecs ? (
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
          ) : (
            <form onSubmit={handleSaveSpecs}>
              <div className="form-group">
                <label htmlFor="edit_property_type">Property Type</label>
                <select
                  id="edit_property_type"
                  value={draftPropertyType}
                  onChange={(e) => {
                    const next = e.target.value;
                    setDraftPropertyType(next);
                    if (next !== "House") {
                      setDraftHouseType("");
                      setDraftOtherHouseType("");
                    }
                    if (next !== "Other") {
                      setDraftOtherProperty("");
                    }
                  }}
                  required
                >
                  <option value="" disabled>
                    Select property type...
                  </option>
                  <option value="House">House</option>
                  <option value="Boutique / Retail Space">Boutique / Retail Space</option>
                  <option value="Office / Studio">Office / Studio</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {draftPropertyType === "House" && (
                <div className="form-group">
                  <label htmlFor="edit_house_type">Type of House</label>
                  <select
                    id="edit_house_type"
                    value={draftHouseType}
                    onChange={(e) => setDraftHouseType(e.target.value)}
                    required
                  >
                    <option value="" disabled>
                      Select type of house...
                    </option>
                    {HOUSE_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                    <option value="Others">Others</option>
                  </select>
                </div>
              )}

              {draftPropertyType === "House" && draftHouseType === "Others" && (
                <div className="form-group">
                  <label htmlFor="edit_other_house_type">Specify Type of House</label>
                  <input
                    id="edit_other_house_type"
                    type="text"
                    placeholder="e.g., Penthouse, Duplex, Villa"
                    value={draftOtherHouseType}
                    onChange={(e) => setDraftOtherHouseType(e.target.value)}
                    required
                  />
                </div>
              )}

              {draftPropertyType === "Other" && (
                <div className="form-group">
                  <label htmlFor="edit_other_property">Specify Property Type</label>
                  <input
                    id="edit_other_property"
                    type="text"
                    placeholder="e.g., Cafe, Gallery, Showroom"
                    value={draftOtherProperty}
                    onChange={(e) => setDraftOtherProperty(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    gap: 8,
                    marginBottom: 6
                  }}
                >
                  <label htmlFor="edit_budget" style={{ marginBottom: 0 }}>
                    Estimated Budget (RM)
                  </label>
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontWeight: 700,
                      fontSize: 13.5,
                      color: "var(--accent)"
                    }}
                  >
                    RM {draftBudgetAmount.toLocaleString("en-MY")}
                  </span>
                </div>
                <input
                  id="edit_budget"
                  type="range"
                  min={50000}
                  max={1000000}
                  step={50000}
                  value={draftBudgetAmount}
                  onChange={(e) => setDraftBudgetAmount(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: 0,
                    accentColor: "var(--accent)",
                    cursor: "pointer"
                  }}
                />
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 11.5,
                    color: "var(--ink-faint)",
                    marginTop: 4,
                    fontFamily: "var(--font-mono)"
                  }}
                >
                  <span>RM 50k</span>
                  <span>RM 500k</span>
                  <span>RM 1M</span>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 14 }}>
                <label htmlFor="edit_scope">Renovation Scope</label>
                <input
                  id="edit_scope"
                  type="text"
                  placeholder="e.g., Kitchen extension, custom cabinetry"
                  value={draftScope}
                  onChange={(e) => setDraftScope(e.target.value)}
                  required
                />
              </div>

              {specsError && (
                <div
                  className="notice notice-crimson"
                  style={{ padding: "8px 12px", fontSize: 12.5, marginBottom: 12 }}
                >
                  {specsError}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setEditingSpecs(false);
                    setSpecsError("");
                  }}
                  disabled={savingSpecs}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={savingSpecs}>
                  {savingSpecs ? "Saving..." : "Save Specifications"}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>

      <section className="panel">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 12,
            marginBottom: 10
          }}
        >
          <div>
            <p className="eyebrow">Client Notes</p>
            <h3 style={{ margin: 0 }}>Design Ideas &amp; Specifics</h3>
          </div>
          {!editingIdeas && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={openIdeasEditor}
            >
              <EditPencilIcon />
              Edit
            </button>
          )}
        </div>

        {!editingIdeas ? (
          <p style={{ color: "var(--ink-muted)", margin: 0, whiteSpace: "pre-wrap" }}>
            {detail.ideas || "No design ideas or specifics recorded yet."}
          </p>
        ) : (
          <form onSubmit={handleSaveIdeas}>
            <div className="form-group" style={{ marginBottom: 12 }}>
              <label htmlFor="edit_design_ideas" className="sr-only">
                Design Ideas &amp; Specifics
              </label>
              <textarea
                id="edit_design_ideas"
                rows={4}
                placeholder="Update client design preferences, spatial requirements, or consultation notes..."
                value={draftIdeas}
                onChange={(e) => setDraftIdeas(e.target.value)}
              />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setEditingIdeas(false)}
                disabled={savingIdeas}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingIdeas}>
                {savingIdeas ? "Saving..." : "Save Notes"}
              </button>
            </div>
          </form>
        )}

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
