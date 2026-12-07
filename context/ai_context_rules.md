# AI VibeCoding Context & Rules
**Project**: Robeen Design Studio Appointment Booking Management System
**Tech Stack**: Next.js 14 (App Router), React, TailwindCSS, Supabase (PostgreSQL), TypeScript (disyorkan).

## 🛑 Strict Rules of Engagement (Non-Negotiables)
1. **App Router Only**: Use Next.js App Router (`/app` directory). Do not use the old Pages router.
2. **Server Components by Default**: All React components must be Server Components unless they require interactivity (e.g., `onClick`, `useState`), in which case, add `"use client"` at the very top.
3. **Database**: Strictly use Supabase for database and authentication. Do not mock database calls if Supabase can be integrated.
4. **Styling**: Use TailwindCSS utility classes. Do not write custom CSS or inline styles unless absolutely necessary.
5. **UI Components**: Prioritize clean, accessible UI (consider using Shadcn UI if permitted, or raw Tailwind).
6. **Error Handling**: Wrap all async API or database calls in `try/catch` blocks.
7. **Context References**: Always refer to `SCHEMA.md` before writing database queries, and `ROUTES.md` before creating new pages.