# Database Schema (Supabase PostgreSQL)

This document outlines the core tables required for the Robeen Design Studio Booking System. 

## 1. `users` (Managed by Supabase Auth + Public Profile)
* `id` (uuid, Primary Key) - Matches Supabase Auth UID
* `email` (text, unique)
* `full_name` (text)
* `phone_number` (text)
* `role` (text) - Enum/Check: 'admin', 'staff', or 'client'
* `is_active` (boolean) - Account status (managed by Admin)
* `created_at` (timestamp)

## 2. `appointments`
* `id` (uuid, Primary Key)
* `client_id` (uuid, Foreign Key -> users.id)
* `assigned_staff_id` (uuid, Foreign Key -> users.id, nullable)
* `appointment_date` (date)
* `appointment_time` (time)
* `status` (text) - Enum: 'pending', 'confirmed', 'completed', 'cancelled'
* `created_at` (timestamp)

## 3. `project_inquiries`
* `id` (uuid, Primary Key)
* `appointment_id` (uuid, Foreign Key -> appointments.id)
* `property_type` (text) - e.g., 'boutique', 'semi-detached', 'condo'
* `renovation_scope` (text)
* `design_ideas` (text)
* `estimated_budget` (text)
* `created_at` (timestamp)

*Note: AI must join `appointments` and `project_inquiries` when displaying booking details on the staff dashboard.*