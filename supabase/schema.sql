-- Huma HRMS production schema. Run this once in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  employee_id text unique not null,
  full_name text not null,
  email text unique not null,
  role text not null default 'employee' check (role in ('employee','admin')),
  job_title text not null default 'Employee',
  department text not null default 'General',
  phone text,
  location text,
  emergency_contact text,
  joining_date date not null default current_date,
  employment_status text not null default 'Active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles(id) on delete cascade,
  work_date date not null default current_date,
  check_in timestamptz,
  check_out timestamptz,
  status text not null default 'Present' check (status in ('Present','Absent','Half-day','Leave')),
  notes text,
  created_at timestamptz not null default now(),
  unique(employee_id, work_date)
);

create table if not exists public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles(id) on delete cascade,
  leave_type text not null check (leave_type in ('Paid leave','Sick leave','Unpaid leave')),
  start_date date not null,
  end_date date not null,
  reason text not null,
  status text not null default 'Pending' check (status in ('Pending','Approved','Rejected')),
  hr_comment text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create table if not exists public.payroll (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles(id) on delete cascade,
  pay_month date not null,
  base_salary numeric(12,2) not null check (base_salary >= 0),
  allowances numeric(12,2) not null default 0 check (allowances >= 0),
  deductions numeric(12,2) not null default 0 check (deductions >= 0),
  status text not null default 'Draft' check (status in ('Draft','Processed','Paid')),
  payment_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(employee_id, pay_month)
);

create index if not exists idx_attendance_employee_date on public.attendance(employee_id, work_date desc);
create index if not exists idx_leave_employee_created on public.leave_requests(employee_id, created_at desc);
create index if not exists idx_leave_pending on public.leave_requests(status) where status = 'Pending';
create index if not exists idx_payroll_employee_month on public.payroll(employee_id, pay_month desc);

create or replace function public.current_user_role()
returns text language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
declare first_account boolean;
begin
  select not exists(select 1 from public.profiles) into first_account;
  insert into public.profiles(id, employee_id, full_name, email, role)
  values (
    new.id,
    'EMP-' || upper(substr(replace(new.id::text, '-', ''), 1, 6)),
    coalesce(nullif(new.raw_user_meta_data->>'full_name',''), split_part(new.email,'@',1)),
    new.email,
    case when first_account then 'admin' else 'employee' end
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.attendance enable row level security;
alter table public.leave_requests enable row level security;
alter table public.payroll enable row level security;

create policy "profiles readable by self or admin" on public.profiles for select to authenticated
using (id = auth.uid() or public.current_user_role() = 'admin');
create policy "profiles editable by self or admin" on public.profiles for update to authenticated
using (id = auth.uid() or public.current_user_role() = 'admin')
with check (id = auth.uid() or public.current_user_role() = 'admin');

create policy "attendance readable by self or admin" on public.attendance for select to authenticated
using (employee_id = auth.uid() or public.current_user_role() = 'admin');
create policy "employees can check in" on public.attendance for insert to authenticated
with check (employee_id = auth.uid());
create policy "employees update own attendance" on public.attendance for update to authenticated
using (employee_id = auth.uid() or public.current_user_role() = 'admin');

create policy "leave readable by self or admin" on public.leave_requests for select to authenticated
using (employee_id = auth.uid() or public.current_user_role() = 'admin');
create policy "employees apply for leave" on public.leave_requests for insert to authenticated
with check (employee_id = auth.uid() and status = 'Pending');
create policy "admins review leave" on public.leave_requests for update to authenticated
using (public.current_user_role() = 'admin');

create policy "payroll readable by self or admin" on public.payroll for select to authenticated
using (employee_id = auth.uid() or public.current_user_role() = 'admin');
create policy "admins manage payroll" on public.payroll for all to authenticated
using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant update(full_name, phone, location, emergency_contact) on public.profiles to authenticated;
grant select, insert, update on public.attendance to authenticated;
grant select, insert, update on public.leave_requests to authenticated;
grant select, insert, update, delete on public.payroll to authenticated;
