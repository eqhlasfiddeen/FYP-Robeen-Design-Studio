# Next.js App Router Structure

**Root Directory**: `/app`

## Public / Client Routes
* `/` (Home page - brief intro to Robeen Design Studio and Call-to-Action to book).
* `/login` (Authentication page for clients, staff, and admins).
* `/book` (Main booking interface: select date/time).
* `/book/details` (Intake form: capture property type, scope, budget, ideas).
* `/dashboard` (Client dashboard to view their own upcoming and past appointments).
* `/dashboard/appointments/[id]` (Client view of a specific appointment's details, brief, and attachments).

## Staff Routes (Protected - Requires 'staff' role)
* `/staff/dashboard` (Centralized calendar view and list of upcoming appointments).
* `/staff/book` (Book a consultation slot on behalf of a walk-in or phone client).
* `/staff/appointments/[id]` (Detailed view of a specific appointment including the linked `project_inquiries` data).
* `/staff/settings` (Manage staff availability, operational hours, and blocked dates).

## Admin Routes (Protected - Requires 'admin' role)
* `/admin/dashboard` (Studio-wide booking overview, staff workload, and activity log).
* `/admin/availability` (Track and manage individual staff availability on the studio calendar).
* `/admin/users` (Manage staff and client accounts, roles, and active status).
* `/admin/portfolio` (Upload photos and manage past studio projects displayed on `/`).

## API Routes
* `/api/notifications` (Webhook or endpoint to trigger SMS/Email reminders upon booking confirmation/cancellation).