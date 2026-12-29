import { assignOptimalStaff, type AssignmentResult } from "@/algorithm/staff-assignment";
import {
  AttachmentItem,
  BookingRecord,
  DEFAULT_BLOCKED,
  DEFAULT_PROJECTS,
  DEFAULT_USERS,
  PortfolioProject,
  StudioUser,
  isAppointmentInPast
} from "@/lib/studio-data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

function durationLabelToMinutes(label: string): number {
  const m = label.toLowerCase();
  if (m.includes("3 hour")) return 180;
  if (m.includes("2 hour 30")) return 150;
  if (m.includes("2 hour")) return 120;
  if (m.includes("1 hour 30")) return 90;
  return 60;
}

function minutesToDurationLabel(mins: number): string {
  if (mins === 180) return "3 hours";
  if (mins === 150) return "2 hours 30 minutes";
  if (mins === 120) return "2 hours";
  if (mins === 90) return "1 hour 30 minutes";
  return "1 hour";
}

// ============================================================================
// USERS
// ============================================================================

export async function fetchUsers(): Promise<StudioUser[]> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return [...DEFAULT_USERS];
  const { data, error } = await sb
    .from("users")
    .select("id, full_name, email, role, is_active")
    .order("created_at", { ascending: false });

  if (error || !data) return [...DEFAULT_USERS];
  return data.map((u) => ({
    id: u.id,
    name: u.full_name,
    email: u.email,
    role: u.role as StudioUser["role"],
    active: Boolean(u.is_active)
  }));
}

export async function findUserByEmail(email: string): Promise<StudioUser | null> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return null;
  const { data, error } = await sb
    .from("users")
    .select("id, full_name, email, role, is_active")
    .ilike("email", email.trim())
    .maybeSingle();

  if (error || !data) return null;
  return {
    id: data.id,
    name: data.full_name,
    email: data.email,
    role: data.role as StudioUser["role"],
    active: Boolean(data.is_active)
  };
}

export async function upsertClientUser(params: {
  email: string;
  fullName?: string;
  phoneNumber?: string;
}): Promise<StudioUser | null> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return null;
  const cleanEmail = params.email.trim().toLowerCase();
  const existing = await findUserByEmail(cleanEmail);
  if (existing) return existing;

  const fallbackName =
    params.fullName?.trim() ||
    cleanEmail.split("@")[0].replace(/[._-]/g, " ") ||
    "Client";

  const { data, error } = await sb
    .from("users")
    .insert({
      email: cleanEmail,
      full_name: fallbackName,
      phone_number: params.phoneNumber?.trim() || null,
      role: "client",
      is_active: true
    })
    .select("id, full_name, email, role, is_active")
    .single();

  if (error || !data) return null;
  return {
    id: data.id,
    name: data.full_name,
    email: data.email,
    role: data.role as StudioUser["role"],
    active: Boolean(data.is_active)
  };
}

export async function addStaffUser(params: {
  fullName: string;
  email: string;
  phoneNumber?: string;
}): Promise<StudioUser | null> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return null;
  const { data, error } = await sb
    .from("users")
    .insert({
      full_name: params.fullName.trim(),
      email: params.email.trim().toLowerCase(),
      phone_number: params.phoneNumber?.trim() || null,
      role: "staff",
      is_active: true
    })
    .select("id, full_name, email, role, is_active")
    .single();

  if (error || !data) return null;
  return {
    id: data.id,
    name: data.full_name,
    email: data.email,
    role: data.role as StudioUser["role"],
    active: Boolean(data.is_active)
  };
}

export async function setUserActive(id: string, isActive: boolean): Promise<boolean> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return false;
  const { error } = await sb.from("users").update({ is_active: isActive }).eq("id", id);
  return !error;
}

export interface UserProfileRecord {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  role: StudioUser["role"];
}

export async function fetchUserProfile(email: string): Promise<UserProfileRecord | null> {
  const sb = getSupabaseBrowserClient();
  if (!sb || !email.trim()) return null;
  const { data, error } = await sb
    .from("users")
    .select("id, full_name, email, phone_number, role")
    .ilike("email", email.trim())
    .maybeSingle();

  if (error || !data) return null;
  return {
    id: data.id,
    fullName: data.full_name || "",
    email: data.email || "",
    phoneNumber: data.phone_number || "",
    role: data.role as StudioUser["role"]
  };
}

export async function updateUserProfile(params: {
  id?: string;
  currentEmail: string;
  fullName: string;
  email: string;
  phoneNumber: string;
}): Promise<{ ok: boolean; error?: string }> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return { ok: true };

  const cleanEmail = params.email.trim().toLowerCase();
  const cleanName = params.fullName.trim();
  const cleanPhone = params.phoneNumber.trim();

  let targetId = params.id;
  if (!targetId) {
    const existing = await findUserByEmail(params.currentEmail);
    targetId = existing?.id;
  }

  if (!targetId) {
    const created = await upsertClientUser({
      email: cleanEmail,
      fullName: cleanName,
      phoneNumber: cleanPhone
    });
    return { ok: Boolean(created), error: created ? undefined : "Could not save profile." };
  }

  const { error } = await sb
    .from("users")
    .update({
      full_name: cleanName,
      email: cleanEmail,
      phone_number: cleanPhone || null
    })
    .eq("id", targetId);

  if (error) {
    return { ok: false, error: error.message };
  }

  // Keep client's existing appointments synced with updated contact details
  await sb
    .from("appointments")
    .update({
      client_name: cleanName,
      client_email: cleanEmail,
      client_phone: cleanPhone || null
    })
    .eq("client_id", targetId);

  return { ok: true };
}

// ============================================================================
// BLOCKED DATES & STAFF LEAVE
// ============================================================================

export async function fetchBlockedDates(): Promise<{
  approved: string[];
  pending: string[];
}> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return { approved: [...DEFAULT_BLOCKED], pending: [] };
  const { data, error } = await sb
    .from("blocked_dates")
    .select("blocked_date, status")
    .order("blocked_date", { ascending: true });

  if (error || !data) return { approved: [...DEFAULT_BLOCKED], pending: [] };
  return {
    approved: data.filter((d) => d.status === "approved").map((d) => d.blocked_date),
    pending: data.filter((d) => d.status === "pending").map((d) => d.blocked_date)
  };
}

export async function requestBlockedDate(dateKey: string): Promise<boolean> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return false;
  const { error } = await sb
    .from("blocked_dates")
    .upsert({ blocked_date: dateKey, status: "pending" }, { onConflict: "blocked_date" });
  return !error;
}

export async function removeBlockedDate(dateKey: string): Promise<boolean> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return false;
  const { error } = await sb.from("blocked_dates").delete().eq("blocked_date", dateKey);
  return !error;
}

export async function approveBlockedDate(dateKey: string): Promise<boolean> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return false;
  const { error } = await sb
    .from("blocked_dates")
    .update({ status: "approved", reviewed_at: new Date().toISOString() })
    .eq("blocked_date", dateKey);
  return !error;
}

export async function fetchStaffLeaveMap(): Promise<Record<string, string[]>> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return {};
  const { data, error } = await sb
    .from("staff_leave")
    .select("staff_id, unavailable_date");

  if (error || !data) return {};
  const map: Record<string, string[]> = {};
  data.forEach((row) => {
    if (!map[row.unavailable_date]) map[row.unavailable_date] = [];
    map[row.unavailable_date].push(row.staff_id);
  });
  return map;
}

export async function toggleStaffLeaveRecord(
  dateKey: string,
  staffId: string,
  currentlyOnLeave: boolean
): Promise<boolean> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return false;
  if (currentlyOnLeave) {
    const { error } = await sb
      .from("staff_leave")
      .delete()
      .eq("unavailable_date", dateKey)
      .eq("staff_id", staffId);
    return !error;
  } else {
    const { error } = await sb
      .from("staff_leave")
      .insert({ unavailable_date: dateKey, staff_id: staffId });
    return !error;
  }
}

// ============================================================================
// PORTFOLIO PROJECTS
// ============================================================================

export async function fetchPortfolioProjects(): Promise<PortfolioProject[]> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return [...DEFAULT_PROJECTS];
  const { data, error } = await sb
    .from("portfolio_projects")
    .select("id, meta_label, title, description, photos")
    .order("created_at", { ascending: false });

  if (error || !data) return [...DEFAULT_PROJECTS];
  return data.map((p) => ({
    id: p.id,
    meta: p.meta_label,
    title: p.title,
    desc: p.description,
    photos: Array.isArray(p.photos) ? (p.photos as string[]) : []
  }));
}

export async function createPortfolioProject(project: {
  meta: string;
  title: string;
  desc: string;
  photos: string[];
}): Promise<PortfolioProject | null> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return null;
  const { data, error } = await sb
    .from("portfolio_projects")
    .insert({
      meta_label: project.meta,
      title: project.title,
      description: project.desc,
      photos: project.photos
    })
    .select("id, meta_label, title, description, photos")
    .single();

  if (error || !data) return null;
  return {
    id: data.id,
    meta: data.meta_label,
    title: data.title,
    desc: data.description,
    photos: Array.isArray(data.photos) ? (data.photos as string[]) : []
  };
}

export async function deletePortfolioProject(id: string): Promise<boolean> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return false;
  const { error } = await sb.from("portfolio_projects").delete().eq("id", id);
  return !error;
}

export async function updatePortfolioProjectPhotos(
  id: string,
  photos: string[]
): Promise<boolean> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return false;
  const { error } = await sb.from("portfolio_projects").update({ photos }).eq("id", id);
  return !error;
}

// ============================================================================
// APPOINTMENTS + PROJECT INQUIRIES + ATTACHMENTS
// ============================================================================

interface RawAppointmentRow {
  id: string;
  reference_code: string;
  client_name: string | null;
  client_email: string | null;
  client_phone: string | null;
  assigned_staff_id: string | null;
  appointment_date: string;
  appointment_time: string;
  duration_minutes: number;
  consultation_type: string;
  location_label: string;
  location_lat: number | null;
  location_lng: number | null;
  status: string;
  project_inquiries:
    | {
        id: string;
        property_type: string;
        renovation_scope: string;
        design_ideas: string | null;
        estimated_budget: string;
        inquiry_attachments?: {
          file_name: string;
          file_size_kb: number | null;
          mime_type: string | null;
          storage_url: string;
        }[];
      }
    | {
        id: string;
        property_type: string;
        renovation_scope: string;
        design_ideas: string | null;
        estimated_budget: string;
        inquiry_attachments?: {
          file_name: string;
          file_size_kb: number | null;
          mime_type: string | null;
          storage_url: string;
        }[];
      }[]
    | null;
}

function mapAppointmentRow(
  row: RawAppointmentRow,
  staffNameMap?: Record<string, string>
): BookingRecord {
  const inquiry = Array.isArray(row.project_inquiries)
    ? row.project_inquiries[0]
    : row.project_inquiries;

  const files: AttachmentItem[] = (inquiry?.inquiry_attachments || []).map((a) => ({
    name: a.file_name,
    sizeKb: a.file_size_kb,
    mime: a.mime_type || undefined,
    dataUrl: a.storage_url
  }));

  return {
    id: row.reference_code,
    clientName: row.client_name || undefined,
    clientEmail: row.client_email || undefined,
    clientPhone: row.client_phone || undefined,
    assignedStaffId: row.assigned_staff_id || undefined,
    assignedStaffName: row.assigned_staff_id
      ? staffNameMap?.[row.assigned_staff_id]
      : undefined,
    date: row.appointment_date,
    duration: minutesToDurationLabel(row.duration_minutes),
    time: row.appointment_time,
    type: row.consultation_type,
    location: row.location_label,
    locationCoords:
      typeof row.location_lat === "number" && typeof row.location_lng === "number"
        ? { lat: row.location_lat, lng: row.location_lng }
        : null,
    property: inquiry?.property_type || "",
    budget: inquiry?.estimated_budget || "",
    scope: inquiry?.renovation_scope || "",
    ideas: inquiry?.design_ideas || "",
    files,
    status: (row.status as BookingRecord["status"]) || "Pending"
  };
}

export async function fetchAppointments(filter?: {
  clientEmail?: string;
}): Promise<BookingRecord[]> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return [];

  let query = sb
    .from("appointments")
    .select(
      `
      id,
      reference_code,
      client_name,
      client_email,
      client_phone,
      assigned_staff_id,
      appointment_date,
      appointment_time,
      duration_minutes,
      consultation_type,
      location_label,
      location_lat,
      location_lng,
      status,
      project_inquiries (
        id,
        property_type,
        renovation_scope,
        design_ideas,
        estimated_budget,
        inquiry_attachments (
          file_name,
          file_size_kb,
          mime_type,
          storage_url
        )
      )
    `
    )
    .order("created_at", { ascending: false });

  if (filter?.clientEmail) {
    query = query.ilike("client_email", filter.clientEmail.trim());
  }

  const [{ data, error }, users] = await Promise.all([query, fetchUsers()]);
  if (error || !data) return [];
  const staffNameMap: Record<string, string> = {};
  users.forEach((u) => {
    staffNameMap[u.id] = u.name;
  });
  const mapped = (data as unknown as RawAppointmentRow[]).map((row) =>
    mapAppointmentRow(row, staffNameMap)
  );

  const now = new Date();
  const pastRefs: string[] = [];
  const normalized = mapped.map((appt) => {
    if (
      (appt.status === "Pending" || appt.status === "Confirmed") &&
      isAppointmentInPast(appt.date, appt.time, now)
    ) {
      pastRefs.push(appt.id);
      return { ...appt, status: "Completed" as const };
    }
    return appt;
  });

  if (pastRefs.length > 0) {
    void sb
      .from("appointments")
      .update({ status: "Completed", updated_at: now.toISOString() })
      .in("reference_code", pastRefs);
  }

  return normalized;
}

export async function fetchAppointmentByRef(refCode: string): Promise<BookingRecord | null> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return null;

  const [{ data, error }, users] = await Promise.all([
    sb
      .from("appointments")
      .select(
        `
      id,
      reference_code,
      client_name,
      client_email,
      client_phone,
      assigned_staff_id,
      appointment_date,
      appointment_time,
      duration_minutes,
      consultation_type,
      location_label,
      location_lat,
      location_lng,
      status,
      project_inquiries (
        id,
        property_type,
        renovation_scope,
        design_ideas,
        estimated_budget,
        inquiry_attachments (
          file_name,
          file_size_kb,
          mime_type,
          storage_url
        )
      )
    `
      )
      .eq("reference_code", refCode)
      .maybeSingle(),
    fetchUsers()
  ]);

  if (error || !data) return null;
  const staffNameMap: Record<string, string> = {};
  users.forEach((u) => {
    staffNameMap[u.id] = u.name;
  });
  const mapped = mapAppointmentRow(data as unknown as RawAppointmentRow, staffNameMap);
  const now = new Date();
  if (
    (mapped.status === "Pending" || mapped.status === "Confirmed") &&
    isAppointmentInPast(mapped.date, mapped.time, now)
  ) {
    void sb
      .from("appointments")
      .update({ status: "Completed", updated_at: now.toISOString() })
      .eq("reference_code", mapped.id);
    return { ...mapped, status: "Completed" };
  }
  return mapped;
}

function toDateKey(dateLabel: string): string | undefined {
  const parsed = new Date(dateLabel);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return `${parsed.getFullYear()}-${parsed.getMonth() + 1}-${parsed.getDate()}`;
}

export async function autoAssignStaffForBooking(params: {
  date: string;
  time: string;
  consultationType: string;
  propertyType: string;
  locationCoords?: { lat: number; lng: number } | null;
}): Promise<AssignmentResult> {
  const [staffUsers, existingBookings, leaveMap, blocked] = await Promise.all([
    fetchUsers(),
    fetchAppointments(),
    fetchStaffLeaveMap(),
    fetchBlockedDates()
  ]);

  const dateKey = toDateKey(params.date);
  const staffLeaveIdsForDate = dateKey ? leaveMap[dateKey] || [] : [];
  const isDateBlocked = dateKey ? blocked.approved.includes(dateKey) : false;

  return assignOptimalStaff({
    date: params.date,
    dateKey,
    time: params.time,
    consultationType: params.consultationType,
    propertyType: params.propertyType,
    locationCoords: params.locationCoords,
    staffUsers,
    existingBookings,
    staffLeaveIdsForDate,
    isDateBlocked
  });
}

export async function createAppointmentRecord(
  payload: Omit<BookingRecord, "id"> & { referenceCode?: string; bookedByStaff?: boolean }
): Promise<BookingRecord | null> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return null;

  let clientId: string | null = null;
  if (payload.clientEmail) {
    const user = await upsertClientUser({
      email: payload.clientEmail,
      fullName: payload.clientName,
      phoneNumber: payload.clientPhone
    });
    clientId = user?.id || null;
  }

  const { data: existingRefs } = await sb.from("appointments").select("reference_code");
  let refCode = payload.referenceCode;
  if (!refCode) {
    if (payload.bookedByStaff) {
      let maxStaffSeq = 2; // Reserve RDS-STF-001 and RDS-STF-002 for built-in examples
      (existingRefs || []).forEach((r) => {
        const m = /^RDS-STF-(\d{1,4})$/.exec(r.reference_code);
        if (m) {
          const n = Number(m[1]);
          if (n > maxStaffSeq) maxStaffSeq = n;
        }
      });
      refCode = `RDS-STF-${String(maxStaffSeq + 1).padStart(3, "0")}`;
    } else {
      let maxSeq = 0;
      (existingRefs || []).forEach((r) => {
        const m = /^RDS-(\d{1,4})$/.exec(r.reference_code);
        if (m) {
          const n = Number(m[1]);
          if (n < 1000 && n > maxSeq) maxSeq = n;
        }
      });
      refCode = `RDS-${String(maxSeq + 1).padStart(3, "0")}`;
    }
  }

  const { data: appt, error: apptErr } = await sb
    .from("appointments")
    .insert({
      reference_code: refCode,
      client_id: clientId,
      client_name: payload.clientName || null,
      client_email: payload.clientEmail || null,
      client_phone: payload.clientPhone || null,
      assigned_staff_id: payload.assignedStaffId || null,
      appointment_date: payload.date,
      appointment_time: payload.time,
      duration_minutes: durationLabelToMinutes(payload.duration),
      consultation_type: payload.type,
      location_label: payload.location,
      location_lat: payload.locationCoords?.lat ?? null,
      location_lng: payload.locationCoords?.lng ?? null,
      status: payload.status
    })
    .select("id, reference_code")
    .single();

  if (apptErr || !appt) {
    console.error("Supabase createAppointmentRecord error:", apptErr);
    return null;
  }

  const { data: inquiry, error: inqErr } = await sb
    .from("project_inquiries")
    .insert({
      appointment_id: appt.id,
      property_type: payload.property,
      renovation_scope: payload.scope,
      design_ideas: payload.ideas || null,
      estimated_budget: payload.budget
    })
    .select("id")
    .single();

  if (!inqErr && inquiry && payload.files && payload.files.length > 0) {
    await sb.from("inquiry_attachments").insert(
      payload.files.map((f) => ({
        inquiry_id: inquiry.id,
        file_name: f.name,
        file_size_kb: f.sizeKb,
        mime_type: f.mime || null,
        storage_url: f.dataUrl || ""
      }))
    );
  }

  return {
    ...payload,
    id: appt.reference_code
  };
}

export async function updateAppointmentStatusRecord(
  refCode: string,
  status: BookingRecord["status"],
  assignedStaffId?: string
): Promise<boolean> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return false;
  const patch: Record<string, unknown> = {
    status,
    updated_at: new Date().toISOString()
  };
  if (assignedStaffId) {
    patch.assigned_staff_id = assignedStaffId;
  }
  const { error } = await sb
    .from("appointments")
    .update(patch)
    .eq("reference_code", refCode);
  return !error;
}

export async function updateAppointmentFullRecord(
  refCode: string,
  updates: Partial<BookingRecord>
): Promise<boolean> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return false;

  const { data: appt, error: findErr } = await sb
    .from("appointments")
    .select("id")
    .eq("reference_code", refCode)
    .maybeSingle();

  if (findErr || !appt) return false;

  const apptPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (updates.clientName !== undefined) apptPatch.client_name = updates.clientName;
  if (updates.clientEmail !== undefined) apptPatch.client_email = updates.clientEmail;
  if (updates.clientPhone !== undefined) apptPatch.client_phone = updates.clientPhone;
  if (updates.date !== undefined) apptPatch.appointment_date = updates.date;
  if (updates.time !== undefined) apptPatch.appointment_time = updates.time;
  if (updates.duration !== undefined) {
    apptPatch.duration_minutes = durationLabelToMinutes(updates.duration);
  }
  if (updates.type !== undefined) apptPatch.consultation_type = updates.type;
  if (updates.location !== undefined) apptPatch.location_label = updates.location;
  if (updates.locationCoords !== undefined) {
    apptPatch.location_lat = updates.locationCoords?.lat ?? null;
    apptPatch.location_lng = updates.locationCoords?.lng ?? null;
  }
  if (updates.status !== undefined) apptPatch.status = updates.status;

  const { error: updErr } = await sb.from("appointments").update(apptPatch).eq("id", appt.id);
  if (updErr) return false;

  const inqPatch: Record<string, unknown> = {};
  if (updates.property !== undefined) inqPatch.property_type = updates.property;
  if (updates.scope !== undefined) inqPatch.renovation_scope = updates.scope;
  if (updates.ideas !== undefined) inqPatch.design_ideas = updates.ideas;
  if (updates.budget !== undefined) inqPatch.estimated_budget = updates.budget;

  if (Object.keys(inqPatch).length > 0) {
    const { error: inqUpdErr } = await sb
      .from("project_inquiries")
      .update(inqPatch)
      .eq("appointment_id", appt.id);
    if (inqUpdErr) return false;
  }

  return true;
}
