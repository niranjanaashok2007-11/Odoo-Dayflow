-- Run once after schema.sql. Prevents employees from changing protected HR fields.
revoke update on public.profiles from authenticated;
grant update(full_name, phone, location, emergency_contact) on public.profiles to authenticated;

create or replace function public.admin_update_employee(
  target_id uuid,
  new_full_name text,
  new_job_title text,
  new_department text,
  new_status text
) returns void language plpgsql security definer set search_path = public
as $$
begin
  if public.current_user_role() <> 'admin' then
    raise exception 'Admin access required';
  end if;
  update public.profiles set
    full_name = new_full_name,
    job_title = new_job_title,
    department = new_department,
    employment_status = new_status,
    updated_at = now()
  where id = target_id;
end $$;

revoke all on function public.admin_update_employee(uuid,text,text,text,text) from public;
grant execute on function public.admin_update_employee(uuid,text,text,text,text) to authenticated;
