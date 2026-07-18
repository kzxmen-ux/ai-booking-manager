create or replace function public.replace_staff_weekly_schedule(
  p_staff_member_id uuid,
  p_intervals jsonb
)
returns integer
language plpgsql
security invoker
set search_path = pg_catalog, public, auth
as $$
declare
  target_organization_id uuid;
  inserted_count integer;
begin
  if p_intervals is null or jsonb_typeof(p_intervals) <> 'array' then
    raise exception using errcode = '22023', message = 'INVALID_WEEKLY_SCHEDULE';
  end if;

  if jsonb_array_length(p_intervals) > 70 then
    raise exception using errcode = '22023', message = 'TOO_MANY_WEEKLY_INTERVALS';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_intervals) as intervals(interval_value)
    where jsonb_typeof(interval_value) <> 'object'
      or not interval_value ?& array['day_of_week', 'start_time', 'end_time']
  ) then
    raise exception using errcode = '22023', message = 'INVALID_WEEKLY_INTERVAL';
  end if;

  select staff.organization_id
  into target_organization_id
  from public.staff_members as staff
  where staff.id = p_staff_member_id;

  if target_organization_id is null then
    raise exception using errcode = 'P0002', message = 'STAFF_MEMBER_NOT_FOUND';
  end if;

  if not exists (
    select 1
    from public.organization_members as membership
    where membership.organization_id = target_organization_id
      and membership.user_id = (select auth.uid())
      and membership.role = 'owner'
      and membership.status = 'active'
  ) then
    raise exception using errcode = '42501', message = 'OWNER_REQUIRED';
  end if;

  delete from public.staff_working_hours
  where organization_id = target_organization_id
    and staff_member_id = p_staff_member_id;

  insert into public.staff_working_hours (
    organization_id,
    staff_member_id,
    day_of_week,
    start_time,
    end_time
  )
  select
    target_organization_id,
    p_staff_member_id,
    (interval_value ->> 'day_of_week')::smallint,
    (interval_value ->> 'start_time')::time without time zone,
    (interval_value ->> 'end_time')::time without time zone
  from jsonb_array_elements(p_intervals) as intervals(interval_value);

  get diagnostics inserted_count = row_count;
  return inserted_count;
end;
$$;

revoke all on function public.replace_staff_weekly_schedule(uuid, jsonb)
  from public, anon, authenticated, service_role;

grant execute on function public.replace_staff_weekly_schedule(uuid, jsonb)
  to authenticated;

comment on function public.replace_staff_weekly_schedule(uuid, jsonb) is
  'Security-invoker atomic schedule replacement. It derives the Organization from Staff and verifies the caller owner membership through RLS.';
