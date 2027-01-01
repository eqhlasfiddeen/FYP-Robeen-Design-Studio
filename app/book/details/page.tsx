"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import { AttachmentItem, BookingRecord, STANDARD_SESSION_LABEL } from "@/lib/studio-data";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { autoAssignStaffForBooking, createAppointmentRecord } from "@/lib/supabase/db";

export default function BookDetailsPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [chosenDate, setChosenDate] = useState("Tue, 8 Dec 2026");
  const [chosenDuration, setChosenDuration] = useState(STANDARD_SESSION_LABEL);
  const [chosenTime, setChosenTime] = useState("11:00 AM");
  const [chosenType, setChosenType] = useState("Face-to-Face");
  const [chosenLocation, setChosenLocation] = useState("Robeen Design Studio, KL");
  const [chosenCoords, setChosenCoords] = useState<{ lat: number; lng: number } | null>(null);

  const [propertyType, setPropertyType] = useState("");
  const [houseType, setHouseType] = useState("");
  const [otherHouseType, setOtherHouseType] = useState("");
  const [otherProperty, setOtherProperty] = useState("");
  const [budgetAmount, setBudgetAmount] = useState(150000);
  const [scope, setScope] = useState(
    "Full ground floor reconfiguration, dry/wet kitchen, and master suite carpentry"
  );
  const [ideas, setIdeas] = useState(
    "Warm minimalist palette with natural limewash walls, fluted oak cabinetry, and maximized natural daylight toward the courtyard."
  );
  const [attachedFiles, setAttachedFiles] = useState<AttachmentItem[]>([]);
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const d = sessionStorage.getItem("robeen_date");
    const dur = sessionStorage.getItem("robeen_duration");
    const t = sessionStorage.getItem("robeen_time");
    const tp = sessionStorage.getItem("robeen_type");
    const loc = sessionStorage.getItem("robeen_location");
    const rawCoords = sessionStorage.getItem("robeen_location_coords");
    if (d) setChosenDate(d);
    if (dur) setChosenDuration(dur);
    if (t && t !== "Not selected") setChosenTime(t);
    if (tp && tp !== "Not selected") setChosenType(tp);
    if (loc && loc !== "Not selected") setChosenLocation(loc);
    if (rawCoords) {
      try {
        const parsed = JSON.parse(rawCoords) as { lat?: number; lng?: number };
        if (typeof parsed.lat === "number" && typeof parsed.lng === "number") {
          setChosenCoords({ lat: parsed.lat, lng: parsed.lng });
        }
      } catch {
        // ignore malformed stored coords
      }
    }
  }, []);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((rawFile) => {
      const entry: AttachmentItem = {
        name: rawFile.name,
        sizeKb: Math.max(1, Math.round(rawFile.size / 1024)),
        mime: rawFile.type || "application/octet-stream",
        dataUrl: null
      };
      if (rawFile.type.startsWith("image/") && rawFile.size <= 1500000) {
        const reader = new FileReader();
        reader.onload = () => {
          entry.dataUrl = typeof reader.result === "string" ? reader.result : null;
          setAttachedFiles((prev) => [...prev]);
        };
        reader.readAsDataURL(rawFile);
      }
      setAttachedFiles((prev) => [...prev, entry]);
    });
    e.target.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError("");
    setSubmitting(true);

    let propertyLabel = propertyType;
    if (propertyLabel === "House") {
      const resolvedHouse =
        houseType === "Others" ? otherHouseType.trim() || "Others" : houseType;
      propertyLabel = `House - ${resolvedHouse}`;
    } else if (propertyLabel === "Other") {
      propertyLabel = otherProperty.trim() || "Other";
    }

    const clientEmail =
      (typeof window !== "undefined" && localStorage.getItem("robeen_client_email")) ||
      "aisyah.rahman@example.com";
    const clientName =
      (typeof window !== "undefined" && localStorage.getItem("robeen_client_name")) ||
      "Client";

    const assignment = await autoAssignStaffForBooking({
      date: chosenDate,
      time: chosenTime,
      consultationType: chosenType,
      propertyType: propertyLabel,
      locationCoords: chosenCoords
    });

    const bookingStatus: BookingRecord["status"] = assignment.assignedStaff
      ? "Confirmed"
      : "Pending";

    const created = await createAppointmentRecord({
      clientEmail,
      clientName,
      assignedStaffId: assignment.assignedStaff?.id,
      assignedStaffName: assignment.assignedStaff?.name,
      date: chosenDate,
      duration: chosenDuration,
      time: chosenTime,
      type: chosenType,
      location: chosenLocation,
      locationCoords: chosenCoords,
      property: propertyLabel,
      scope,
      budget: `RM ${budgetAmount.toLocaleString("en-MY")}`,
      ideas,
      files: attachedFiles,
      status: bookingStatus
    });

    if (isSupabaseConfigured() && !created) {
      setSubmitting(false);
      setSubmitError(
        "Could not save your booking to the database. Please check your connection and try again."
      );
      return;
    }

    sessionStorage.removeItem("robeen_rds209_status");
    const payload: BookingRecord = created || {
      id: "RDS-209",
      date: chosenDate,
      duration: chosenDuration,
      time: chosenTime,
      type: chosenType,
      location: chosenLocation,
      locationCoords: chosenCoords,
      assignedStaffId: assignment.assignedStaff?.id,
      assignedStaffName: assignment.assignedStaff?.name,
      property: propertyLabel,
      scope,
      budget: `RM ${budgetAmount.toLocaleString("en-MY")}`,
      ideas,
      files: attachedFiles,
      status: bookingStatus
    };
    try {
      sessionStorage.setItem("robeen_new_booking", JSON.stringify(payload));
    } catch {
      payload.files = attachedFiles.map(({ name, sizeKb, mime }) => ({
        name,
        sizeKb,
        mime,
        dataUrl: null
      }));
      sessionStorage.setItem("robeen_new_booking", JSON.stringify(payload));
    }
    router.push("/dashboard?booked=1");
  }

  return (
    <RoleShell role="client" routeLabel="/book/details" requireClientAuth>
      <main className="container">
        <div className="stepper">
          <div className="step-item done">
            <span className="step-num">&#10003;</span>
            <Link href="/book">Select Date &amp; Time</Link>
          </div>
          <div className="step-divider"></div>
          <div className="step-item active">
            <span className="step-num">2</span>
            <span>Project Details</span>
          </div>
          <div className="step-divider"></div>
          <div className="step-item">
            <span className="step-num">3</span>
            <span>Confirmation</span>
          </div>
        </div>

        <div className="grid-sidebar">
          <section className="panel">
            <p className="eyebrow">Step 02 &middot; Pre-Consultation Intake</p>
            <h2>Tell us about your space</h2>
            <p style={{ color: "var(--ink-muted)", fontSize: 14, marginBottom: 24 }}>
              Our architects review these requirements before your session so we can prepare relevant
              material samples and layout ideas.
            </p>

            <form onSubmit={handleSubmit}>
              <div className="grid-2">
                <div>
                  <div className="form-group">
                    <label htmlFor="property_type">Property Type</label>
                    <select
                      id="property_type"
                      value={propertyType}
                      onChange={(e) => setPropertyType(e.target.value)}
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

                  {propertyType === "House" && (
                    <div className="form-group">
                      <label htmlFor="house_type">Type of House</label>
                      <select
                        id="house_type"
                        value={houseType}
                        onChange={(e) => setHouseType(e.target.value)}
                        required
                      >
                        <option value="" disabled>
                          Select type of house...
                        </option>
                        <option value="Terrace / Link House">Terrace / Link House</option>
                        <option value="Semi-Detached House">Semi-Detached House</option>
                        <option value="Condominium / Apartment">Condominium / Apartment</option>
                        <option value="Bungalow / Detached">Bungalow / Detached</option>
                        <option value="Cluster House">Cluster House</option>
                        <option value="Others">Others</option>
                      </select>
                    </div>
                  )}

                  {propertyType === "House" && houseType === "Others" && (
                    <div className="form-group">
                      <label htmlFor="other_house_type">Specify Type of House</label>
                      <input
                        id="other_house_type"
                        type="text"
                        placeholder="e.g., Penthouse, Duplex, Villa"
                        value={otherHouseType}
                        onChange={(e) => setOtherHouseType(e.target.value)}
                        required
                      />
                    </div>
                  )}

                  {propertyType === "Other" && (
                    <div className="form-group">
                      <label htmlFor="other_property">Specify Property Type</label>
                      <input
                        id="other_property"
                        type="text"
                        placeholder="e.g., Cafe, Gallery, Showroom"
                        value={otherProperty}
                        onChange={(e) => setOtherProperty(e.target.value)}
                        required
                      />
                    </div>
                  )}
                </div>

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
                    <label htmlFor="estimated_budget" style={{ marginBottom: 0 }}>
                      Estimated Budget (RM)
                    </label>
                    <span
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontWeight: 700,
                        fontSize: 14,
                        color: "var(--accent)"
                      }}
                    >
                      RM {budgetAmount.toLocaleString("en-MY")}
                    </span>
                  </div>
                  <input
                    id="estimated_budget"
                    type="range"
                    min={50000}
                    max={1000000}
                    step={50000}
                    value={budgetAmount}
                    onChange={(e) => setBudgetAmount(Number(e.target.value))}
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
                  <p className="field-hint" style={{ marginTop: 6 }}>
                    Slide in increments of RM 50,000.
                  </p>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="renovation_scope">Renovation Scope</label>
                <input
                  id="renovation_scope"
                  type="text"
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  required
                />
                <p className="field-hint">
                  Specify areas involved (e.g., kitchen extension, facade, interior fit-out).
                </p>
              </div>

              <div className="form-group">
                <label htmlFor="design_ideas">Design Ideas &amp; Specifics</label>
                <textarea
                  id="design_ideas"
                  value={ideas}
                  onChange={(e) => setIdeas(e.target.value)}
                  required
                />
                <div style={{ marginTop: 12 }}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,.pdf,.dwg"
                    onChange={handleFileChange}
                    style={{ display: "none" }}
                  />
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      + Add Photos, References, or Blueprints
                    </button>
                    <span className="field-hint" style={{ margin: 0 }}>
                      Optional &middot; JPG, PNG, PDF, or DWG
                    </span>
                  </div>
                  {attachedFiles.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                      {attachedFiles.map((file, idx) => (
                        <span
                          key={`${file.name}-${idx}`}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 8,
                            padding: "5px 10px",
                            border: "1px solid var(--border-strong)",
                            background: "var(--bg)",
                            borderRadius: 4,
                            fontSize: 12.5
                          }}
                        >
                          <span>
                            {file.name}{" "}
                            <span style={{ color: "var(--ink-faint)" }}>({file.sizeKb} KB)</span>
                          </span>
                          <button
                            type="button"
                            aria-label={`Remove ${file.name}`}
                            onClick={() =>
                              setAttachedFiles((prev) => prev.filter((_, i) => i !== idx))
                            }
                            style={{
                              border: "none",
                              background: "none",
                              color: "var(--ink-muted)",
                              cursor: "pointer",
                              fontSize: 15,
                              lineHeight: 1,
                              padding: "0 2px"
                            }}
                          >
                            x
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {submitError && (
                <div
                  className="notice notice-crimson"
                  style={{ marginTop: 18, padding: "10px 12px", fontSize: 13 }}
                >
                  {submitError}
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  marginTop: 26
                }}
              >
                <Link href="/book" className="btn btn-secondary">
                  &larr; Change Date / Time
                </Link>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? "Saving..." : "Confirm Booking →"}
                </button>
              </div>
            </form>
          </section>

          <aside className="panel-alt">
            <p className="eyebrow">Locked Slot</p>
            <h3>Appointment Summary</h3>
            <div className="kv-list" style={{ margin: "18px 0" }}>
              <div className="kv-label">Session Type</div>
              <div>{chosenType}</div>
              {chosenType !== "Virtual (Video Call)" && (
                <>
                  <div className="kv-label">Location</div>
                  <div>
                    <div>{chosenLocation}</div>
                    {chosenCoords && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${chosenCoords.lat},${chosenCoords.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: "inline-block",
                          marginTop: 4,
                          fontSize: 12,
                          fontWeight: 600,
                          textDecoration: "underline"
                        }}
                      >
                        View pin on Google Maps &rarr;
                      </a>
                    )}
                  </div>
                </>
              )}
              <div className="kv-label">Date</div>
              <div style={{ fontWeight: 600 }}>{chosenDate}</div>
              <div className="kv-label">Time</div>
              <div style={{ fontFamily: "var(--font-mono)", fontWeight: 600 }}>{chosenTime}</div>
              <div className="kv-label">Status on Submit</div>
              <div>
                <span className="status status-pending">Pending</span>
              </div>
            </div>
            <div className="divider"></div>
            <p style={{ fontSize: 13, color: "var(--ink-muted)", margin: 0 }}>
              Upon confirmation, an email/SMS notification will be queued and your appointment will
              appear in your Client Dashboard.
            </p>
          </aside>
        </div>
      </main>
    </RoleShell>
  );
}
