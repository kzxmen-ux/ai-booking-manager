create extension if not exists btree_gist with schema extensions;

create type public.staff_schedule_exception_type as enum (
  'day_off',
  'vacation',
  'temporary_unavailability',
  'special_working_hours'
);

create table public.staff_working_hours (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  staff_member_id uuid not null,
  day_of_week smallint not null,
  start_time time without time zone not null,
  end_time time without time zone not null,
  start_minute smallint generated always as (
    (
      extract(hour from start_time)::integer * 60
      + extract(minute from start_time)::integer
    )::smallint
  ) stored,
  end_minute smallint generated always as (
    (
      extract(hour from end_time)::integer * 60
      + extract(minute from end_time)::integer
    )::smallint
  ) stored,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint staff_working_hours_organization_id_id_key
    unique (organization_id, id),
  constraint staff_working_hours_staff_member_fkey
    foreign key (organization_id, staff_member_id)
    references public.staff_members (organization_id, id)
    on delete restrict,
  constraint staff_working_hours_day_of_week_valid
    check (day_of_week between 1 and 7),
  constraint staff_working_hours_time_range_valid
    check (start_time < end_time),
  constraint staff_working_hours_minute_precision
    check (
      extract(second from start_time) = 0
      and extract(second from end_time) = 0
    ),
  constraint staff_working_hours_exact_interval_key
    unique (
      organization_id,
      staff_member_id,
      day_of_week,
      start_time,
      end_time
    ),
  constraint staff_working_hours_no_overlap
    exclude using gist (
      organization_id with =,
      staff_member_id with =,
      day_of_week with =,
      int4range(start_minute, end_minute, '[)') with &&
    )
);

create table public.staff_schedule_exceptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  staff_member_id uuid not null,
  exception_type public.staff_schedule_exception_type not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint staff_schedule_exceptions_organization_id_id_key
    unique (organization_id, id),
  constraint staff_schedule_exceptions_staff_member_fkey
    foreign key (organization_id, staff_member_id)
    references public.staff_members (organization_id, id)
    on delete restrict,
  constraint staff_schedule_exceptions_time_range_valid
    check (starts_at < ends_at),
  constraint staff_schedule_exceptions_special_hours_single_local_date
    check (
      exception_type <> 'special_working_hours'
      or (starts_at at time zone 'Asia/Almaty')::date
        = ((ends_at - interval '1 microsecond') at time zone 'Asia/Almaty')::date
    ),
  constraint staff_schedule_exceptions_reason_is_trimmed
    check (
      reason is null
      or (
        reason = btrim(reason)
        and char_length(reason) between 1 and 500
      )
    ),
  constraint staff_schedule_exceptions_special_hours_no_overlap
    exclude using gist (
      organization_id with =,
      staff_member_id with =,
      tstzrange(starts_at, ends_at, '[)') with &&
    )
    where (exception_type = 'special_working_hours')
);

create index staff_working_hours_organization_staff_day_idx
  on public.staff_working_hours (
    organization_id,
    staff_member_id,
    day_of_week,
    start_time,
    id
  );

create index staff_schedule_exceptions_organization_staff_range_idx
  on public.staff_schedule_exceptions using gist (
    organization_id,
    staff_member_id,
    tstzrange(starts_at, ends_at, '[)')
  );

create or replace function private.prevent_schedule_resource_reassignment()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if new.organization_id is distinct from old.organization_id then
    raise exception using
      errcode = 'P0001',
      message = 'TENANT_OWNERSHIP_IMMUTABLE';
  end if;

  if new.staff_member_id is distinct from old.staff_member_id then
    raise exception using
      errcode = 'P0001',
      message = 'SCHEDULE_STAFF_IMMUTABLE';
  end if;

  return new;
end;
$$;

create trigger staff_working_hours_set_updated_at
before update on public.staff_working_hours
for each row execute function private.set_updated_at();

create trigger staff_schedule_exceptions_set_updated_at
before update on public.staff_schedule_exceptions
for each row execute function private.set_updated_at();

create trigger staff_working_hours_prevent_resource_reassignment
before update on public.staff_working_hours
for each row execute function private.prevent_schedule_resource_reassignment();

create trigger staff_schedule_exceptions_prevent_resource_reassignment
before update on public.staff_schedule_exceptions
for each row execute function private.prevent_schedule_resource_reassignment();

alter table public.staff_working_hours enable row level security;
alter table public.staff_schedule_exceptions enable row level security;

create policy "staff_working_hours_select_active_member"
on public.staff_working_hours
for select
to authenticated
using (
  (select auth.uid()) is not null
  and private.has_active_organization_membership(organization_id)
);

create policy "staff_working_hours_insert_owner"
on public.staff_working_hours
for insert
to authenticated
with check (
  (select auth.uid()) is not null
  and private.has_owner_organization_membership(organization_id)
);

create policy "staff_working_hours_update_owner"
on public.staff_working_hours
for update
to authenticated
using (
  (select auth.uid()) is not null
  and private.has_owner_organization_membership(organization_id)
)
with check (
  (select auth.uid()) is not null
  and private.has_owner_organization_membership(organization_id)
);

create policy "staff_working_hours_delete_owner"
on public.staff_working_hours
for delete
to authenticated
using (
  (select auth.uid()) is not null
  and private.has_owner_organization_membership(organization_id)
);

create policy "staff_schedule_exceptions_select_active_member"
on public.staff_schedule_exceptions
for select
to authenticated
using (
  (select auth.uid()) is not null
  and private.has_active_organization_membership(organization_id)
);

create policy "staff_schedule_exceptions_insert_owner"
on public.staff_schedule_exceptions
for insert
to authenticated
with check (
  (select auth.uid()) is not null
  and private.has_owner_organization_membership(organization_id)
);

create policy "staff_schedule_exceptions_update_owner"
on public.staff_schedule_exceptions
for update
to authenticated
using (
  (select auth.uid()) is not null
  and private.has_owner_organization_membership(organization_id)
)
with check (
  (select auth.uid()) is not null
  and private.has_owner_organization_membership(organization_id)
);

create policy "staff_schedule_exceptions_delete_owner"
on public.staff_schedule_exceptions
for delete
to authenticated
using (
  (select auth.uid()) is not null
  and private.has_owner_organization_membership(organization_id)
);

revoke all on table public.staff_working_hours
  from public, anon, authenticated, service_role;
revoke all on table public.staff_schedule_exceptions
  from public, anon, authenticated, service_role;

grant select on table public.staff_working_hours to authenticated;
grant insert (
  organization_id,
  staff_member_id,
  day_of_week,
  start_time,
  end_time
)
  on table public.staff_working_hours to authenticated;
grant update (day_of_week, start_time, end_time)
  on table public.staff_working_hours to authenticated;
grant delete on table public.staff_working_hours to authenticated;

grant select on table public.staff_schedule_exceptions to authenticated;
grant insert (
  organization_id,
  staff_member_id,
  exception_type,
  starts_at,
  ends_at,
  reason
)
  on table public.staff_schedule_exceptions to authenticated;
grant update (exception_type, starts_at, ends_at, reason)
  on table public.staff_schedule_exceptions to authenticated;
grant delete on table public.staff_schedule_exceptions to authenticated;

create or replace function public.replace_staff_weekly_schedule(
  p_staff_member_id uuid,
  p_intervals jsonb
)
returns integer
language plpgsql
security invoker
set search_path = pg_catalog, public, private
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

  if not private.has_owner_organization_membership(target_organization_id) then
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

revoke all on function private.prevent_schedule_resource_reassignment()
  from public, anon, authenticated, service_role;

revoke all on function public.replace_staff_weekly_schedule(uuid, jsonb)
  from public, anon, authenticated, service_role;

grant execute on function public.replace_staff_weekly_schedule(uuid, jsonb)
  to authenticated;

comment on table public.staff_working_hours is
  'Recurring local wall-clock Staff availability interpreted in the Organization timezone.';

comment on table public.staff_schedule_exceptions is
  'Exact UTC Staff schedule overrides. Blocking types may overlap; special working hours may not.';

comment on function public.replace_staff_weekly_schedule(uuid, jsonb) is
  'Security-invoker atomic schedule replacement. It accepts no Organization ID and requires active owner membership.';
