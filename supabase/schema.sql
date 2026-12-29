``-- Robeen Design Studio — Supabase PostgreSQL Schema
-- Run this in Supabase Dashboard -> SQL Editor -> New Query

create extension if not exists "pgcrypto";

-- 1. Users (Clients, Studio Staff, Admins)
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  full_name text not null,
  phone_number text,
  role text not null default 'client' check (role in ('client', 'staff', 'admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Appointments
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  reference_code text unique not null,
  client_id uuid references public.users(id) on delete set null,
  client_name text,
  client_email text,
  client_phone text,
  assigned_staff_id uuid references public.users(id) on delete set null,
  appointment_date text not null,
  appointment_time text not null,
  duration_minutes int not null default 60,
  consultation_type text not null,
  location_label text not null,
  location_lat double precision,
  location_lng double precision,
  status text not null default 'Pending' check (status in ('Pending', 'Confirmed', 'Completed', 'Cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Project Inquiries (1:1 with Appointments)
create table if not exists public.project_inquiries (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique references public.appointments(id) on delete cascade,
  property_type text not null,
  renovation_scope text not null,
  design_ideas text,
  estimated_budget text not null,
  created_at timestamptz not null default now()
);

-- 4. Inquiry Attachments (0..* per Project Inquiry)
create table if not exists public.inquiry_attachments (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.project_inquiries(id) on delete cascade,
  file_name text not null,
  file_size_kb int,
  mime_type text,
  storage_url text not null,
  uploaded_at timestamptz not null default now()
);

-- 5. Blocked Dates (Staff requests -> Admin approves/rejects)
create table if not exists public.blocked_dates (
  id uuid primary key default gen_random_uuid(),
  blocked_date text unique not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  requested_by uuid references public.users(id) on delete set null,
  reviewed_by uuid references public.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- 6. Staff Leave (Per-staff unavailable dates managed by Admin)
create table if not exists public.staff_leave (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.users(id) on delete cascade,
  unavailable_date text not null,
  created_at timestamptz not null default now(),
  unique (staff_id, unavailable_date)
);

-- 7. Portfolio Projects (Past Studio Projects)
create table if not exists public.portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  meta_label text not null,
  title text not null,
  description text not null,
  photos jsonb not null default '[]'::jsonb,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.users enable row level security;
alter table public.appointments enable row level security;
alter table public.project_inquiries enable row level security;
alter table public.inquiry_attachments enable row level security;
alter table public.blocked_dates enable row level security;
alter table public.staff_leave enable row level security;
alter table public.portfolio_projects enable row level security;

-- Development / FYP policies (tighten with auth.uid() rules before production launch)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

create policy "Allow all access to users" on public.users for all using (true) with check (true);
create policy "Allow all access to appointments" on public.appointments for all using (true) with check (true);
create policy "Allow all access to project_inquiries" on public.project_inquiries for all using (true) with check (true);
create policy "Allow all access to inquiry_attachments" on public.inquiry_attachments for all using (true) with check (true);
create policy "Allow all access to blocked_dates" on public.blocked_dates for all using (true) with check (true);
create policy "Allow all access to staff_leave" on public.staff_leave for all using (true) with check (true);
create policy "Allow all access to portfolio_projects" on public.portfolio_projects for all using (true) with check (true);

-- Seed initial Admin, Staff, and Portfolio Projects
insert into public.users (email, full_name, phone_number, role, is_active) values
  ('admin@robeenstudio.com', 'Eqhlas Fiddeen', '+60 17-688 4144', 'admin', true),
  ('hakim@robeenstudio.com', 'Ar. Hakim Razak', '+60 12-300 1001', 'staff', true),
  ('meilin@robeenstudio.com', 'Mei Lin Tan', '+60 12-300 1002', 'staff', true),
  ('rina@robeenstudio.com', 'Rina Sofea', '+60 12-300 1003', 'staff', true)
on conflict (email) do nothing;

insert into public.blocked_dates (blocked_date, status) values
  ('2026-12-25', 'approved'),
  ('2027-1-1', 'approved')
on conflict (blocked_date) do nothing;

insert into public.portfolio_projects (meta_label, title, description, photos) values
  ('SEMI-DETACHED · 2026', 'Damansara Heights Residence', 'Full ground-floor reconfiguration, courtyard daylighting, and custom oak joinery.', '[]'::jsonb),
  ('BOUTIQUE / RETAIL · 2025', 'Atelier Kohi, Bangsar', 'Minimalist retail fit-out with limewash plaster walls and monolithic stone counter.', '[]'::jsonb),
  ('CONDOMINIUM · 2025', 'Mont Kiara Penthouse', 'Open-plan living spatial planning, fluted timber paneling, and warm ambient lighting.', '[]'::jsonb);

-- Seed 2 example staff-booked appointments (RDS-STF-001, RDS-STF-002)
insert into public.appointments (
  reference_code, client_name, client_email, client_phone, assigned_staff_id,
  appointment_date, appointment_time, duration_minutes, consultation_type, location_label, status
)
select
  'RDS-STF-001', 'Nurul Izzah Kamal', 'izzah.kamal@example.com', '+60 12-908 3341',
  (select id from public.users where email = 'hakim@robeenstudio.com' limit 1),
  'Fri, 18 Dec 2026', '11:00 AM', 60, 'Face-to-Face', 'Robeen Design Studio, Kelana Square (PJ)', 'Confirmed'
on conflict (reference_code) do nothing;

insert into public.appointments (
  reference_code, client_name, client_email, client_phone,
  appointment_date, appointment_time, duration_minutes, consultation_type, location_label, status
) values (
  'RDS-STF-002', 'Marcus Wong', 'marcus.wong@example.com', '+60 16-445 7820',
  'Sat, 19 Dec 2026', '02:00 PM', 60, 'Virtual (Video Call)', 'Online (Google Meet)', 'Pending'
)
on conflict (reference_code) do nothing;
``