-- PRF Control Room — Supabase schema
-- Run this in Supabase SQL editor on a fresh project.

-- 1. Profiles (one row per auth user, created after you invite them)
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('supervisor', 'control_room', 'technician', 'admin')),
  department text, -- department key from src/lib/departments.js, mainly relevant to supervisors
  phone text,
  created_at timestamptz default now()
);

-- 2. Issues (the core flagging table)
create table if not exists issues (
  id uuid primary key default gen_random_uuid(),
  department text not null,
  sub_area text,
  asset text not null,
  description text not null,
  priority text not null check (priority in ('low', 'medium', 'high', 'critical')),
  status text not null default 'open' check (status in ('open', 'assigned', 'in_progress', 'resolved', 'closed')),
  raised_by uuid not null references profiles(id),
  assigned_to uuid references profiles(id),
  sla_deadline timestamptz,
  resolution_note text,
  created_at timestamptz default now(),
  assigned_at timestamptz,
  resolved_at timestamptz
);

create index if not exists issues_status_idx on issues(status);
create index if not exists issues_assigned_to_idx on issues(assigned_to);
create index if not exists issues_department_idx on issues(department);

-- 3. Row Level Security
alter table profiles enable row level security;
alter table issues enable row level security;

-- Profiles: everyone signed in can read profiles (needed to show names/assign technicians),
-- but only the user themself (or a service role) can update their own row.
create policy "profiles are readable by any signed-in user"
  on profiles for select
  using (auth.role() = 'authenticated');

create policy "users can update their own profile"
  on profiles for update
  using (auth.uid() = id);

-- Issues: any signed-in user can read all issues (shop-floor transparency).
-- Adjust this if you want supervisors to only see their own department's issues.
create policy "issues are readable by any signed-in user"
  on issues for select
  using (auth.role() = 'authenticated');

-- Supervisors and admins can raise issues on their own behalf.
create policy "signed-in users can raise issues"
  on issues for insert
  with check (auth.uid() = raised_by);

-- Control room and technicians update issues (assign, start, resolve).
-- Kept permissive at the DB level; the UI already restricts which fields
-- each role edits. Tighten with a role check via a security-definer function
-- if you want DB-level role enforcement.
create policy "signed-in users can update issues"
  on issues for update
  using (auth.role() = 'authenticated');

-- 4. Seed accounts (do this from Supabase Auth dashboard, then insert profile rows)
-- Example, after creating an auth user via Authentication > Users:
-- insert into profiles (id, full_name, role, department) values
--   ('paste-user-uuid-here', 'Ramesh (RM Processing)', 'supervisor', 'rm_processing'),
--   ('paste-user-uuid-here', 'Control Room', 'control_room', null),
--   ('paste-user-uuid-here', 'Suresh (Electrician)', 'technician', null);
