create type public.booking_status as enum (
  'confirmed',
  'cancelled',
  'completed',
  'no_show'
);

create type public.booking_source as enum (
  'dashboard',
  'website'
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null
    references public.organizations (id) on delete restrict,
  name text not null,
  phone_e164 text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint customers_organization_id_id_key
    unique (organization_id, id),
  constraint customers_organization_phone_key
    unique (organization_id, phone_e164),
  constraint customers_name_is_trimmed check (
    name = btrim(name)
    and char_length(name) between 1 and 120
  ),
  constraint customers_phone_e164_valid check (
    phone_e164 ~ '^\+7[0-9]{10}$'
  )
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  customer_id uuid not null,
  service_id uuid not null,
  staff_member_id uuid not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  timezone_snapshot text not null,
  status public.booking_status not null default 'confirmed',
  source public.booking_source not null,
  price_minor_snapshot bigint not null,
  duration_minutes_snapshot integer not null,
  currency_snapshot text not null,
  service_name_ru_snapshot text not null,
  service_name_kk_snapshot text not null,
  customer_name_snapshot text not null,
  customer_phone_snapshot text not null,
  customer_comment text,
  idempotency_key uuid not null,
  created_by_user_id uuid references auth.users (id) on delete restrict,
  cancelled_at timestamptz,
  cancellation_reason text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint bookings_organization_id_id_key
    unique (organization_id, id),
  constraint bookings_organization_idempotency_key
    unique (organization_id, idempotency_key),
  constraint bookings_customer_fkey
    foreign key (organization_id, customer_id)
    references public.customers (organization_id, id)
    on delete restrict,
  constraint bookings_staff_service_fkey
    foreign key (organization_id, staff_member_id, service_id)
    references public.staff_services (organization_id, staff_member_id, service_id)
    on delete restrict,
  constraint bookings_interval_valid check (start_at < end_at),
  constraint bookings_duration_valid check (
    duration_minutes_snapshot between 5 and 720
    and end_at = start_at + make_interval(mins => duration_minutes_snapshot)
  ),
  constraint bookings_price_non_negative check (price_minor_snapshot >= 0),
  constraint bookings_currency_kzt check (currency_snapshot = 'KZT'),
  constraint bookings_timezone_almaty check (timezone_snapshot = 'Asia/Almaty'),
  constraint bookings_service_name_ru_is_trimmed check (
    service_name_ru_snapshot = btrim(service_name_ru_snapshot)
    and char_length(service_name_ru_snapshot) between 1 and 160
  ),
  constraint bookings_service_name_kk_is_trimmed check (
    service_name_kk_snapshot = btrim(service_name_kk_snapshot)
    and char_length(service_name_kk_snapshot) between 1 and 160
  ),
  constraint bookings_customer_name_is_trimmed check (
    customer_name_snapshot = btrim(customer_name_snapshot)
    and char_length(customer_name_snapshot) between 1 and 120
  ),
  constraint bookings_customer_phone_valid check (
    customer_phone_snapshot ~ '^\+7[0-9]{10}$'
  ),
  constraint bookings_customer_comment_is_trimmed check (
    customer_comment is null
    or (
      customer_comment = btrim(customer_comment)
      and char_length(customer_comment) between 1 and 1000
    )
  ),
  constraint bookings_cancellation_metadata_valid check (
    (
      status = 'cancelled'
      and cancelled_at is not null
      and (
        cancellation_reason is null
        or (
          cancellation_reason = btrim(cancellation_reason)
          and char_length(cancellation_reason) between 1 and 500
        )
      )
    )
    or (
      status <> 'cancelled'
      and cancelled_at is null
      and cancellation_reason is null
    )
  ),
  constraint bookings_staff_time_no_overlap
    exclude using gist (
      organization_id with =,
      staff_member_id with =,
      tstzrange(start_at, end_at, '[)') with &&
    )
    where (status in ('confirmed', 'completed', 'no_show'))
);

create index bookings_organization_start_idx
  on public.bookings (organization_id, start_at, id);

create index bookings_organization_status_start_idx
  on public.bookings (organization_id, status, start_at, id);

create index bookings_organization_customer_start_idx
  on public.bookings (organization_id, customer_id, start_at desc, id);

create index bookings_organization_staff_service_idx
  on public.bookings (organization_id, staff_member_id, service_id);

create index bookings_created_by_user_idx
  on public.bookings (created_by_user_id)
  where created_by_user_id is not null;

create or replace function private.normalize_kz_phone(input_phone text)
returns text
language plpgsql
immutable
strict
set search_path = pg_catalog
as $$
declare
  trimmed_phone text := btrim(input_phone);
  digits text;
begin
  if char_length(trimmed_phone) > 32
    or trimmed_phone !~ '^[0-9+() -]+$'
  then
    return null;
  end if;

  digits := regexp_replace(trimmed_phone, '[^0-9]', '', 'g');

  if char_length(digits) = 10 then
    return '+7' || digits;
  end if;

  if char_length(digits) = 11 and left(digits, 1) = '8' then
    return '+7' || substr(digits, 2);
  end if;

  if char_length(digits) = 11 and left(digits, 1) = '7' then
    return '+' || digits;
  end if;

  return null;
end;
$$;

create or replace function private.lock_booking_staff(target_staff_member_id uuid)
returns void
language plpgsql
set search_path = pg_catalog
as $$
begin
  perform pg_advisory_xact_lock(
    hashtextextended('booking-staff:' || target_staff_member_id::text, 0)
  );
end;
$$;

create or replace function private.booking_slot_fits_schedule(
  target_organization_id uuid,
  target_staff_member_id uuid,
  target_start_at timestamptz,
  target_end_at timestamptz
)
returns boolean
language plpgsql
stable
set search_path = pg_catalog, public
as $$
declare
  local_date date;
  local_day_start timestamptz;
  local_day_end timestamptz;
  base_ranges tstzmultirange;
  blocked_ranges tstzmultirange;
  effective_ranges tstzmultirange;
begin
  local_date := (target_start_at at time zone 'Asia/Almaty')::date;
  local_day_start := local_date::timestamp at time zone 'Asia/Almaty';
  local_day_end := (local_date + 1)::timestamp at time zone 'Asia/Almaty';

  if ((target_end_at - interval '1 microsecond') at time zone 'Asia/Almaty')::date
    <> local_date
  then
    return false;
  end if;

  select range_agg(tstzrange(exception.starts_at, exception.ends_at, '[)'))
  into base_ranges
  from public.staff_schedule_exceptions as exception
  where exception.organization_id = target_organization_id
    and exception.staff_member_id = target_staff_member_id
    and exception.exception_type = 'special_working_hours'
    and exception.starts_at < local_day_end
    and exception.ends_at > local_day_start;

  if base_ranges is null then
    select range_agg(
      tstzrange(
        (local_date + hours.start_time) at time zone 'Asia/Almaty',
        (local_date + hours.end_time) at time zone 'Asia/Almaty',
        '[)'
      )
    )
    into base_ranges
    from public.staff_working_hours as hours
    where hours.organization_id = target_organization_id
      and hours.staff_member_id = target_staff_member_id
      and hours.day_of_week = extract(isodow from local_date)::smallint;
  end if;

  if base_ranges is null then
    return false;
  end if;

  select range_agg(tstzrange(exception.starts_at, exception.ends_at, '[)'))
  into blocked_ranges
  from public.staff_schedule_exceptions as exception
  where exception.organization_id = target_organization_id
    and exception.staff_member_id = target_staff_member_id
    and exception.exception_type in (
      'day_off',
      'vacation',
      'temporary_unavailability'
    )
    and exception.starts_at < target_end_at
    and exception.ends_at > target_start_at;

  effective_ranges := base_ranges - coalesce(blocked_ranges, '{}'::tstzmultirange);
  return effective_ranges @> tstzrange(target_start_at, target_end_at, '[)');
end;
$$;

create or replace function private.prevent_customer_tenant_reassignment()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if new.organization_id is distinct from old.organization_id then
    raise exception using errcode = 'P0001', message = 'TENANT_OWNERSHIP_IMMUTABLE';
  end if;

  return new;
end;
$$;

create or replace function private.protect_booking_history()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if row(
    new.organization_id,
    new.customer_id,
    new.service_id,
    new.staff_member_id,
    new.timezone_snapshot,
    new.source,
    new.price_minor_snapshot,
    new.duration_minutes_snapshot,
    new.currency_snapshot,
    new.service_name_ru_snapshot,
    new.service_name_kk_snapshot,
    new.customer_name_snapshot,
    new.customer_phone_snapshot,
    new.customer_comment,
    new.idempotency_key,
    new.created_by_user_id,
    new.created_at
  ) is distinct from row(
    old.organization_id,
    old.customer_id,
    old.service_id,
    old.staff_member_id,
    old.timezone_snapshot,
    old.source,
    old.price_minor_snapshot,
    old.duration_minutes_snapshot,
    old.currency_snapshot,
    old.service_name_ru_snapshot,
    old.service_name_kk_snapshot,
    old.customer_name_snapshot,
    old.customer_phone_snapshot,
    old.customer_comment,
    old.idempotency_key,
    old.created_by_user_id,
    old.created_at
  ) then
    raise exception using errcode = 'P0001', message = 'BOOKING_HISTORY_IMMUTABLE';
  end if;

  if new.status is distinct from old.status
    and not (old.status = 'confirmed' and new.status in ('cancelled', 'completed', 'no_show'))
  then
    raise exception using errcode = 'P0001', message = 'INVALID_BOOKING_TRANSITION';
  end if;

  if (new.start_at is distinct from old.start_at or new.end_at is distinct from old.end_at)
    and (old.status <> 'confirmed' or new.status <> 'confirmed')
  then
    raise exception using errcode = 'P0001', message = 'TERMINAL_BOOKING_TIME_IMMUTABLE';
  end if;

  if old.status <> 'confirmed'
    and (
      new.cancelled_at is distinct from old.cancelled_at
      or new.cancellation_reason is distinct from old.cancellation_reason
    )
  then
    raise exception using errcode = 'P0001', message = 'TERMINAL_BOOKING_METADATA_IMMUTABLE';
  end if;

  return new;
end;
$$;

create trigger customers_set_updated_at
before update on public.customers
for each row execute function private.set_updated_at();

create trigger customers_prevent_tenant_reassignment
before update on public.customers
for each row execute function private.prevent_customer_tenant_reassignment();

create trigger bookings_set_updated_at
before update on public.bookings
for each row execute function private.set_updated_at();

create trigger bookings_protect_history
before update on public.bookings
for each row execute function private.protect_booking_history();

alter table public.customers enable row level security;
alter table public.bookings enable row level security;

create policy "customers_select_active_member"
on public.customers
for select
to authenticated
using (
  (select auth.uid()) is not null
  and private.has_active_organization_membership(organization_id)
);

create policy "bookings_select_active_member"
on public.bookings
for select
to authenticated
using (
  (select auth.uid()) is not null
  and private.has_active_organization_membership(organization_id)
);

revoke all on table public.customers
  from public, anon, authenticated, service_role;
revoke all on table public.bookings
  from public, anon, authenticated, service_role;

grant select on table public.customers to authenticated;
grant select on table public.bookings to authenticated;

create or replace function private.create_confirmed_booking_core(
  p_target_organization_id uuid,
  p_service_id uuid,
  p_staff_member_id uuid,
  p_start_at timestamptz,
  p_customer_name text,
  p_customer_phone text,
  p_customer_comment text,
  p_idempotency_key uuid,
  p_source public.booking_source,
  p_actor_user_id uuid
)
returns public.bookings
language plpgsql
set search_path = ''
as $$
declare
  target_organization_id uuid;
  normalized_name text := btrim(p_customer_name);
  normalized_phone text := private.normalize_kz_phone(p_customer_phone);
  normalized_comment text := nullif(btrim(p_customer_comment), '');
  service_duration integer;
  service_price bigint;
  service_currency text;
  service_name_ru text;
  service_name_kk text;
  target_end_at timestamptz;
  target_customer_id uuid;
  existing_booking public.bookings;
  created_booking public.bookings;
begin
  if p_target_organization_id is null
    or p_service_id is null
    or p_staff_member_id is null
    or p_start_at is null
    or p_idempotency_key is null
    or p_source is null
    or normalized_name is null
    or char_length(normalized_name) not between 1 and 120
    or normalized_phone is null
    or (normalized_comment is not null and char_length(normalized_comment) > 1000)
  then
    raise exception using errcode = '22023', message = 'INVALID_BOOKING_INPUT';
  end if;

  select
    assignment.organization_id,
    service.duration_minutes,
    service.price_minor,
    service.currency,
    translation_ru.name,
    translation_kk.name
  into
    target_organization_id,
    service_duration,
    service_price,
    service_currency,
    service_name_ru,
    service_name_kk
  from public.staff_services as assignment
  join public.services as service
    on service.organization_id = assignment.organization_id
    and service.id = assignment.service_id
  join public.staff_members as staff
    on staff.organization_id = assignment.organization_id
    and staff.id = assignment.staff_member_id
  join public.service_translations as translation_ru
    on translation_ru.organization_id = service.organization_id
    and translation_ru.service_id = service.id
    and translation_ru.locale = 'ru'
  join public.service_translations as translation_kk
    on translation_kk.organization_id = service.organization_id
    and translation_kk.service_id = service.id
    and translation_kk.locale = 'kk'
  where assignment.service_id = p_service_id
    and assignment.staff_member_id = p_staff_member_id
    and assignment.organization_id = p_target_organization_id
    and assignment.is_active
    and service.is_active
    and staff.is_active
  for share of assignment, service, staff;

  if target_organization_id is null then
    raise exception using errcode = 'P0002', message = 'BOOKING_RESOURCE_UNAVAILABLE';
  end if;

  perform private.lock_booking_staff(p_staff_member_id);
  perform pg_advisory_xact_lock(
    hashtextextended(
      'booking-idempotency:' || target_organization_id::text || ':' || p_idempotency_key::text,
      0
    )
  );

  select booking.*
  into existing_booking
  from public.bookings as booking
  where booking.organization_id = target_organization_id
    and booking.idempotency_key = p_idempotency_key;

  if existing_booking.id is not null then
    if existing_booking.service_id = p_service_id
      and existing_booking.staff_member_id = p_staff_member_id
      and existing_booking.start_at = p_start_at
      and existing_booking.customer_name_snapshot = normalized_name
      and existing_booking.customer_phone_snapshot = normalized_phone
      and existing_booking.customer_comment is not distinct from normalized_comment
    then
      return existing_booking;
    end if;

    raise exception using errcode = '23505', message = 'IDEMPOTENCY_KEY_REUSED';
  end if;

  if date_trunc('minute', p_start_at) <> p_start_at
    or extract(minute from p_start_at at time zone 'Asia/Almaty')::integer % 15 <> 0
    or p_start_at < now() + interval '60 minutes'
    or (p_start_at at time zone 'Asia/Almaty')::date
      > (now() at time zone 'Asia/Almaty')::date + 60
  then
    raise exception using errcode = '22023', message = 'BOOKING_TIME_INVALID';
  end if;

  target_end_at := p_start_at + make_interval(mins => service_duration);

  if not private.booking_slot_fits_schedule(
    target_organization_id,
    p_staff_member_id,
    p_start_at,
    target_end_at
  ) then
    raise exception using errcode = 'P0001', message = 'BOOKING_OUTSIDE_AVAILABILITY';
  end if;

  if exists (
    select 1
    from public.bookings as conflict
    where conflict.organization_id = target_organization_id
      and conflict.staff_member_id = p_staff_member_id
      and conflict.status in ('confirmed', 'completed', 'no_show')
      and conflict.start_at < target_end_at
      and conflict.end_at > p_start_at
  ) then
    raise exception using errcode = '23P01', message = 'BOOKING_SLOT_UNAVAILABLE';
  end if;

  insert into public.customers (organization_id, name, phone_e164)
  values (target_organization_id, normalized_name, normalized_phone)
  on conflict (organization_id, phone_e164)
  do update set name = excluded.name
  returning id into target_customer_id;

  insert into public.bookings (
    organization_id,
    customer_id,
    service_id,
    staff_member_id,
    start_at,
    end_at,
    timezone_snapshot,
    status,
    source,
    price_minor_snapshot,
    duration_minutes_snapshot,
    currency_snapshot,
    service_name_ru_snapshot,
    service_name_kk_snapshot,
    customer_name_snapshot,
    customer_phone_snapshot,
    customer_comment,
    idempotency_key,
    created_by_user_id
  )
  values (
    target_organization_id,
    target_customer_id,
    p_service_id,
    p_staff_member_id,
    p_start_at,
    target_end_at,
    'Asia/Almaty',
    'confirmed',
    p_source,
    service_price,
    service_duration,
    service_currency,
    service_name_ru,
    service_name_kk,
    normalized_name,
    normalized_phone,
    normalized_comment,
    p_idempotency_key,
    p_actor_user_id
  )
  returning * into created_booking;

  return created_booking;
end;
$$;

create or replace function public.create_confirmed_booking(
  p_service_id uuid,
  p_staff_member_id uuid,
  p_start_at timestamptz,
  p_customer_name text,
  p_customer_phone text,
  p_customer_comment text,
  p_idempotency_key uuid
)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_user_id uuid := (select auth.uid());
  target_organization_id uuid;
begin
  if actor_user_id is null then
    raise exception using errcode = '42501', message = 'AUTHENTICATION_REQUIRED';
  end if;

  select assignment.organization_id
  into target_organization_id
  from public.staff_services as assignment
  where assignment.service_id = p_service_id
    and assignment.staff_member_id = p_staff_member_id;

  if target_organization_id is null then
    raise exception using errcode = 'P0002', message = 'BOOKING_RESOURCE_UNAVAILABLE';
  end if;

  if not exists (
    select 1
    from public.organization_members as membership
    where membership.organization_id = target_organization_id
      and membership.user_id = actor_user_id
      and membership.role = 'owner'
      and membership.status = 'active'
  ) then
    raise exception using errcode = '42501', message = 'OWNER_REQUIRED';
  end if;

  return private.create_confirmed_booking_core(
    target_organization_id,
    p_service_id,
    p_staff_member_id,
    p_start_at,
    p_customer_name,
    p_customer_phone,
    p_customer_comment,
    p_idempotency_key,
    'dashboard'::public.booking_source,
    actor_user_id
  );
end;
$$;

create or replace function public.reschedule_booking(
  p_booking_id uuid,
  p_start_at timestamptz
)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_user_id uuid := (select auth.uid());
  target_booking public.bookings;
  target_end_at timestamptz;
begin
  if actor_user_id is null then
    raise exception using errcode = '42501', message = 'AUTHENTICATION_REQUIRED';
  end if;

  if p_booking_id is null or p_start_at is null then
    raise exception using errcode = '22023', message = 'INVALID_BOOKING_INPUT';
  end if;

  select booking.*
  into target_booking
  from public.bookings as booking
  where booking.id = p_booking_id
  for update;

  if target_booking.id is null
    or not exists (
      select 1
      from public.organization_members as membership
      where membership.organization_id = target_booking.organization_id
        and membership.user_id = actor_user_id
        and membership.role = 'owner'
        and membership.status = 'active'
    )
  then
    raise exception using errcode = 'P0002', message = 'BOOKING_NOT_FOUND';
  end if;

  if target_booking.status <> 'confirmed' then
    raise exception using errcode = 'P0001', message = 'INVALID_BOOKING_TRANSITION';
  end if;

  if not exists (
    select 1
    from public.staff_services as assignment
    join public.services as service
      on service.organization_id = assignment.organization_id
      and service.id = assignment.service_id
    join public.staff_members as staff
      on staff.organization_id = assignment.organization_id
      and staff.id = assignment.staff_member_id
    where assignment.organization_id = target_booking.organization_id
      and assignment.staff_member_id = target_booking.staff_member_id
      and assignment.service_id = target_booking.service_id
      and assignment.is_active
      and service.is_active
      and staff.is_active
  ) then
    raise exception using errcode = 'P0002', message = 'BOOKING_RESOURCE_UNAVAILABLE';
  end if;

  perform private.lock_booking_staff(target_booking.staff_member_id);

  if date_trunc('minute', p_start_at) <> p_start_at
    or extract(minute from p_start_at at time zone 'Asia/Almaty')::integer % 15 <> 0
    or p_start_at < now() + interval '60 minutes'
    or (p_start_at at time zone 'Asia/Almaty')::date
      > (now() at time zone 'Asia/Almaty')::date + 60
  then
    raise exception using errcode = '22023', message = 'BOOKING_TIME_INVALID';
  end if;

  target_end_at := p_start_at
    + make_interval(mins => target_booking.duration_minutes_snapshot);

  if not private.booking_slot_fits_schedule(
    target_booking.organization_id,
    target_booking.staff_member_id,
    p_start_at,
    target_end_at
  ) then
    raise exception using errcode = 'P0001', message = 'BOOKING_OUTSIDE_AVAILABILITY';
  end if;

  if exists (
    select 1
    from public.bookings as conflict
    where conflict.organization_id = target_booking.organization_id
      and conflict.staff_member_id = target_booking.staff_member_id
      and conflict.id <> target_booking.id
      and conflict.status in ('confirmed', 'completed', 'no_show')
      and conflict.start_at < target_end_at
      and conflict.end_at > p_start_at
  ) then
    raise exception using errcode = '23P01', message = 'BOOKING_SLOT_UNAVAILABLE';
  end if;

  update public.bookings
  set start_at = p_start_at, end_at = target_end_at
  where id = target_booking.id
  returning * into target_booking;

  return target_booking;
end;
$$;

create or replace function private.transition_booking(
  target_booking_id uuid,
  target_status public.booking_status,
  target_cancellation_reason text
)
returns public.bookings
language plpgsql
set search_path = ''
as $$
declare
  actor_user_id uuid := (select auth.uid());
  target_booking public.bookings;
  normalized_reason text := nullif(btrim(target_cancellation_reason), '');
begin
  if actor_user_id is null then
    raise exception using errcode = '42501', message = 'AUTHENTICATION_REQUIRED';
  end if;

  if target_booking_id is null
    or target_status not in ('cancelled', 'completed', 'no_show')
    or (normalized_reason is not null and char_length(normalized_reason) > 500)
  then
    raise exception using errcode = '22023', message = 'INVALID_BOOKING_INPUT';
  end if;

  if target_status <> 'cancelled' and normalized_reason is not null then
    raise exception using errcode = '22023', message = 'INVALID_CANCELLATION_REASON';
  end if;

  select booking.*
  into target_booking
  from public.bookings as booking
  where booking.id = target_booking_id
  for update;

  if target_booking.id is null
    or not exists (
      select 1
      from public.organization_members as membership
      where membership.organization_id = target_booking.organization_id
        and membership.user_id = actor_user_id
        and membership.role = 'owner'
        and membership.status = 'active'
    )
  then
    raise exception using errcode = 'P0002', message = 'BOOKING_NOT_FOUND';
  end if;

  if target_booking.status = target_status then
    return target_booking;
  end if;

  if target_booking.status <> 'confirmed' then
    raise exception using errcode = 'P0001', message = 'INVALID_BOOKING_TRANSITION';
  end if;

  update public.bookings
  set
    status = target_status,
    cancelled_at = case when target_status = 'cancelled' then now() else null end,
    cancellation_reason = case
      when target_status = 'cancelled' then normalized_reason
      else null
    end
  where id = target_booking.id
  returning * into target_booking;

  return target_booking;
end;
$$;

create or replace function public.cancel_booking(
  p_booking_id uuid,
  p_cancellation_reason text default null
)
returns public.bookings
language sql
security definer
set search_path = ''
as $$
  select private.transition_booking(
    p_booking_id,
    'cancelled'::public.booking_status,
    p_cancellation_reason
  );
$$;

create or replace function public.complete_booking(p_booking_id uuid)
returns public.bookings
language sql
security definer
set search_path = ''
as $$
  select private.transition_booking(
    p_booking_id,
    'completed'::public.booking_status,
    null
  );
$$;

create or replace function public.mark_booking_no_show(p_booking_id uuid)
returns public.bookings
language sql
security definer
set search_path = ''
as $$
  select private.transition_booking(
    p_booking_id,
    'no_show'::public.booking_status,
    null
  );
$$;

revoke all on function private.normalize_kz_phone(text)
  from public, anon, authenticated, service_role;
revoke all on function private.lock_booking_staff(uuid)
  from public, anon, authenticated, service_role;
revoke all on function private.booking_slot_fits_schedule(uuid, uuid, timestamptz, timestamptz)
  from public, anon, authenticated, service_role;
revoke all on function private.prevent_customer_tenant_reassignment()
  from public, anon, authenticated, service_role;
revoke all on function private.protect_booking_history()
  from public, anon, authenticated, service_role;
revoke all on function private.create_confirmed_booking_core(
  uuid, uuid, uuid, timestamptz, text, text, text, uuid,
  public.booking_source, uuid
) from public, anon, authenticated, service_role;
revoke all on function private.transition_booking(uuid, public.booking_status, text)
  from public, anon, authenticated, service_role;

revoke all on function public.create_confirmed_booking(
  uuid, uuid, timestamptz, text, text, text, uuid
) from public, anon, authenticated, service_role;
revoke all on function public.reschedule_booking(uuid, timestamptz)
  from public, anon, authenticated, service_role;
revoke all on function public.cancel_booking(uuid, text)
  from public, anon, authenticated, service_role;
revoke all on function public.complete_booking(uuid)
  from public, anon, authenticated, service_role;
revoke all on function public.mark_booking_no_show(uuid)
  from public, anon, authenticated, service_role;

grant execute on function public.create_confirmed_booking(
  uuid, uuid, timestamptz, text, text, text, uuid
) to authenticated;
grant execute on function public.reschedule_booking(uuid, timestamptz)
  to authenticated;
grant execute on function public.cancel_booking(uuid, text)
  to authenticated;
grant execute on function public.complete_booking(uuid)
  to authenticated;
grant execute on function public.mark_booking_no_show(uuid)
  to authenticated;

comment on table public.customers is
  'Organization-scoped booking Customers deduplicated by normalized Kazakhstan phone.';
comment on table public.bookings is
  'Automatically confirmed appointments with immutable historical snapshots and overlap protection.';
comment on function public.create_confirmed_booking(
  uuid, uuid, timestamptz, text, text, text, uuid
) is
  'Owner-only atomic dashboard Booking creation. Organization, status, end time, actor, and snapshots are database-derived.';
