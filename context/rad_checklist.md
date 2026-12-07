# RAD Sprints & Development Checklist

Methodology: Rapid Application Development (RAD)

## 🟩 Phase 1: Project Setup
- [ ] Initialize Next.js project with TailwindCSS.
- [ ] Setup Supabase project (Auth + Database tables based on `SCHEMA.md`).
- [ ] Connect Antigravity IDE to the repository.

## 🟩 Phase 2: User Design (Iteration 1 - Core Booking)
- [ ] Build Client Registration & Login.
- [ ] Build the real-time calendar availability view (`/book`).
- [ ] Build the Pre-Consultation Form (`/book/details`).
- [ ] Connect booking form to Supabase (Insert into `appointments` and `project_inquiries`).

## 🟩 Phase 3: User Design (Iteration 2 - Staff & Admin Modules)
- [ ] Build Staff Dashboard layout (`/staff/dashboard`) and Staff-assisted booking (`/staff/book`).
- [ ] Fetch and display all bookings from Supabase.
- [ ] Create detailed view for Staff to evaluate client design ideas before the meeting.
- [ ] Implement booking status updates (Confirm/Cancel).
- [ ] Build Admin Overview (`/admin/dashboard`) and User & Role Management (`/admin/users`).

## 🟩 Phase 4: Construction & Refinement
- [ ] Integrate automated email/SMS notifications (e.g., Resend or Twilio).
- [ ] UI/UX polishing based on staff feedback.
- [ ] Final system validation and error handling check.