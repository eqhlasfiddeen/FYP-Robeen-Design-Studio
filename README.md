# Appointment Booking Management System for Robeen Design Studio

## 📌 Project Overview

This project is a centralized, digital Appointment Booking Management System custom-built for **Robeen Design Studio**, a design and build architecture SME. The system aims to transition the studio from unstructured manual scheduling (via WhatsApp and Instagram) to an automated web platform.

This system will solve current operational bottlenecks, including scheduling conflicts, double-bookings, lost client requirements, and high administrative overhead, ultimately aligning with UN SDGs 8 and 9.

## 🛠 Tech Stack Requirements (Based on FYP Specs)

* **Framework:** Next.js (React-based framework for robust front-end and API routes)
* **Database:** Supabase PostgreSQL (Strict requirement as per methodology)
* **Development Environment:** Antigravity IDE
* **UI/UX Reference:** Antigravity (Prototypes to be developed and iteratively refined here)

## 👥 User Roles & Access Levels

The system has three primary actors:

1. **Client (End-User)**

   * Seeks interior design, renovation, or architecture services.

   * Needs to view availability, book consultations, and submit initial project details.

2. **Studio Staff (Staff)**

   * Manages the studio's consultation schedule, reviews incoming project briefs, books slots on behalf of walk-in/phone clients, and manages operational hours and blocked dates.

3. **System Administrator (Admin)**

   * Oversees system-wide operations, manages staff and client user accounts/roles, monitors studio-wide booking metrics, and configures system-level policies.

## ⚙️ Core Functional Requirements

### 1. Real-Time Availability & Scheduling

* **Live Calendar Sync:** The scheduling interface must draw live data from the backend database.

* **Instant Slot Locking:** When a client selects a time slot, the database must execute a real-time update to lock that slot across all views instantly to prevent double-booking.

### 2. Client Booking & Intake Workflow (Client-Side)

* **Availability View:** Clients can view available face-to-face consultation windows based on staff availability.

* **Pre-Consultation Data Capture:** During booking, clients MUST be able to submit detailed project requirements. The form should capture:

  * Property Type (e.g., boutique, semi-detached house)

  * Renovation Scope

  * Design Ideas / Specifics

  * Preliminary Requirements / Budget

### 3. Staff Management Dashboard (Staff-Side)

* **Centralized Calendar:** A visual calendar integrated into the system for schedule tracking and operational planning.

* **Requirement Traceability:** Staff must be able to view the submitted pre-consultation data (property type, scope, etc.) attached to each specific appointment to prepare for the meeting.

* **Booking Management:** Ability to update, reschedule, or cancel appointments.

### 4. Admin Oversight & User Management (Admin-Side)

* **User & Role Management:** Create, activate/deactivate, and assign roles (`client`, `staff`, `admin`) for studio team members and clients.

* **Studio-Wide Overview:** Monitor overall consultation volume, confirmation/cancellation trends, and staff workload.

### 5. Automated Notifications & Reminders

* **Automated Alerts:** The system must dispatch instant confirmation alerts and timely reminders (via Email or SMS).

* **Triggers:** Notifications should trigger when an appointment is booked, edited, updated, or canceled.

* **Goal:** Reduce client "no-show" rates and keep internal staff updated on daily schedule changes.

## 🗄️ Suggested Database Entities (Supabase PostgreSQL)

To support the above requirements, the database should at minimum include:

* `Users`: (Staff credentials, Client profiles/contact info)

* `Appointments`: (Date, time, status \[pending, confirmed, completed, cancelled\], assigned staff)

* `Project_Inquiries`: (Linked to appointment: Property type, scope, design ideas, attached files if applicable)

## 🚀 Development Methodology

This project strictly follows the **Rapid Application Development (RAD)** methodology.
Development should focus on rapid prototyping within Antigravity, continuous user feedback loops, and iterative refinement of the UI/UX in Next.js before finalizing the backend construction and database integration with Supabase.
