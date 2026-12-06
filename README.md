# Appointment Booking Management System for Robeen Design Studio

## 📌 Project Overview

This project is a centralized, digital **Appointment Booking Management System** custom-built for **Robeen Design Studio**, a design and build architecture SME. The system aims to transition the studio from unstructured manual scheduling (via WhatsApp and Instagram) to an automated web platform.

This system will solve current operational bottlenecks, including scheduling conflicts, double-bookings, lost client requirements, and high administrative overhead, ultimately aligning with **UN SDGs 8 and 9**.

---

## 🛠 Tech Stack Requirements (Based on FYP Specs)

- **Database:** MySQL (strict requirement as per methodology)
- **Frontend / Backend:** Standard web stack (e.g., HTML/CSS/JS, React, Node.js, or PHP — at developer discretion, must integrate with MySQL)
- **Development Environment:** Visual Studio Code (VS Code)
- **UI/UX Reference:** Figma (prototypes to be provided/iterated)

---

## 👥 User Roles & Access Levels

The system has two primary actors:

### Client (End-User)
- Seeks interior design, renovation, or architecture services.
- Needs to view availability, book consultations, and submit initial project details.

### Administrative Staff (Admin)
- Manages the studio's schedule, evaluates incoming project inquiries, and oversees the consultation pipeline.

---

## ⚙️ Core Functional Requirements

### 1. Real-Time Availability & Scheduling
- **Live Calendar Sync:** The scheduling interface must draw live data from the backend database.
- **Instant Slot Locking:** When a client selects a time slot, the database must execute a real-time update to lock that slot across all views instantly to prevent double-booking.

### 2. Client Booking & Intake Workflow (Client-Side)
- **Availability View:** Clients can view available face-to-face consultation windows based on staff availability.
- **Pre-Consultation Data Capture:** During booking, clients **must** be able to submit detailed project requirements. The form should capture:
  - Property Type (e.g., boutique, semi-detached house)
  - Renovation Scope
  - Design Ideas / Specifics
  - Preliminary Requirements / Budget *(optional, but recommended based on similar system analysis)*

### 3. Admin Management Dashboard (Admin-Side)
- **Centralized Calendar:** A visual calendar integrated into the system for schedule tracking and operational planning.
- **Requirement Traceability:** Admins must be able to view the submitted pre-consultation data (property type, scope, etc.) attached to each specific appointment to prepare for the meeting.
- **Booking Management:** Ability to update, reschedule, or cancel appointments.

### 4. Automated Notifications & Reminders
- **Automated Alerts:** The system must dispatch instant confirmation alerts and timely reminders (via Email or SMS).
- **Triggers:** Notifications should trigger when an appointment is booked, edited, updated, or canceled.
- **Goal:** Reduce client "no-show" rates and keep internal staff updated on daily schedule changes.

---

## 🗄️ Suggested Database Entities (MySQL)

To support the above requirements, the database should at minimum include:

- **`Users`:** Admin credentials, Client profiles/contact info
- **`Appointments`:** Date, time, status (`pending`, `confirmed`, `completed`, `cancelled`), assigned staff
- **`Project_Inquiries`:** Linked to appointment (property type, scope, design ideas, attached files if applicable)

---

## 🚀 Development Methodology

This project strictly follows the **Rapid Application Development (RAD)** methodology.

Development should focus on rapid prototyping, continuous user feedback loops, and iterative refinement of the UI/UX before finalizing the backend construction.
