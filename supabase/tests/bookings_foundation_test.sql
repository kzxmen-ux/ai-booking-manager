begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('30000000-0000-4000-8000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'booking-owner-a@example.test', 'unused', now(), '{}', '{}', now(), now()),
  ('30000000-0000-4000-8000-0000000000b2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'booking-owner-b@example.test', 'unused', now(), '{}', '{}', now(), now()),
  ('30000000-0000-4000-8000-0000000000c3', '00000000-0000-0000-8000-000000000000', 'authenticated', 'authenticated', 'booking-member-a@example.test', 'unused', now(), '{}', '{}', now(), now()),
  ('30000000-0000-4000-8000-0000000000d4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'booking-inactive-a@example.test', 'unused', now(), '{}', '{}', now(), now());

select ok((select relrowsecurity from pg_class where oid = 'public.customers'::regclass), 'customers has RLS enabled');
select ok((select relrowsecurity from pg_class where oid = 'public.bookings'::regclass), 'bookings has RLS enabled');
select is(enum_range(null::public.booking_status)::text, '{confirmed,cancelled,completed,no_show}', 'booking statuses are exact');
select is(enum_range(null::public.booking_source)::text, '{dashboard,website}', 'booking sources are exact');

set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-0000000000a1', true);
select set_config('test.booking_org_a', public.create_organization('Booking A', 'Owner A')::text, true);
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-0000000000b2', true);
select set_config('test.booking_org_b', public.create_organization('Booking B', 'Owner B')::text, true);
reset role;

insert into public.organization_members (organization_id, user_id, role, status)
values
  (current_setting('test.booking_org_a')::uuid, '30000000-0000-4000-8000-0000000000c3', 'staff', 'active'),
  (current_setting('test.booking_org_a')::uuid, '30000000-0000-4000-8000-0000000000d4', 'staff', 'inactive');

set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-0000000000a1', true);
select set_config('test.booking_service_a', public.create_service(current_setting('test.booking_org_a')::uuid, 60, 12000, true, 'Стрижка', null, 'Шаш қию', null)::text, true);
select set_config('test.booking_service_inactive', public.create_service(current_setting('test.booking_org_a')::uuid, 45, 8000, false, 'Неактивная', null, 'Белсенді емес', null)::text, true);

with inserted as (
  insert into public.staff_members (organization_id, display_name, is_active)
  values
    (current_setting('test.booking_org_a')::uuid, 'Staff A1', true),
    (current_setting('test.booking_org_a')::uuid, 'Staff A2', true),
    (current_setting('test.booking_org_a')::uuid, 'Staff A inactive', false),
    (current_setting('test.booking_org_a')::uuid, 'Staff A unassigned', true)
  returning id, display_name
)
select
  set_config('test.booking_staff_a1', max(id::text) filter (where display_name = 'Staff A1'), true),
  set_config('test.booking_staff_a2', max(id::text) filter (where display_name = 'Staff A2'), true),
  set_config('test.booking_staff_inactive', max(id::text) filter (where display_name = 'Staff A inactive'), true),
  set_config('test.booking_staff_unassigned', max(id::text) filter (where display_name = 'Staff A unassigned'), true)
from inserted;

insert into public.staff_services (organization_id, staff_member_id, service_id, is_active)
values
  (current_setting('test.booking_org_a')::uuid, current_setting('test.booking_staff_a1')::uuid, current_setting('test.booking_service_a')::uuid, true),
  (current_setting('test.booking_org_a')::uuid, current_setting('test.booking_staff_a2')::uuid, current_setting('test.booking_service_a')::uuid, true),
  (current_setting('test.booking_org_a')::uuid, current_setting('test.booking_staff_inactive')::uuid, current_setting('test.booking_service_a')::uuid, true),
  (current_setting('test.booking_org_a')::uuid, current_setting('test.booking_staff_a1')::uuid, current_setting('test.booking_service_inactive')::uuid, true);

select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-0000000000b2', true);
select set_config('test.booking_service_b', public.create_service(current_setting('test.booking_org_b')::uuid, 60, 9000, true, 'B RU', null, 'B KK', null)::text, true);
with inserted as (
  insert into public.staff_members (organization_id, display_name, is_active)
  values (current_setting('test.booking_org_b')::uuid, 'Staff B', true)
  returning id
)
select set_config('test.booking_staff_b', id::text, true) from inserted;
insert into public.staff_services (organization_id, staff_member_id, service_id, is_active)
values (current_setting('test.booking_org_b')::uuid, current_setting('test.booking_staff_b')::uuid, current_setting('test.booking_service_b')::uuid, true);

reset role;
select set_config('test.booking_local_date', ((now() at time zone 'Asia/Almaty')::date + 7)::text, true);
select set_config('test.booking_start_10', (((current_setting('test.booking_local_date')::date + time '10:00') at time zone 'Asia/Almaty')::text), true);
select set_config('test.booking_start_11', (((current_setting('test.booking_local_date')::date + time '11:00') at time zone 'Asia/Almaty')::text), true);
select set_config('test.booking_start_12', (((current_setting('test.booking_local_date')::date + time '12:00') at time zone 'Asia/Almaty')::text), true);
select set_config('test.booking_start_13', (((current_setting('test.booking_local_date')::date + time '13:00') at time zone 'Asia/Almaty')::text), true);
select set_config('test.booking_start_15', (((current_setting('test.booking_local_date')::date + time '15:00') at time zone 'Asia/Almaty')::text), true);

set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-0000000000a1', true);
insert into public.staff_schedule_exceptions (organization_id, staff_member_id, exception_type, starts_at, ends_at)
select current_setting('test.booking_org_a')::uuid, staff_id, 'special_working_hours',
  (current_setting('test.booking_local_date')::date + time '09:00') at time zone 'Asia/Almaty',
  (current_setting('test.booking_local_date')::date + time '18:00') at time zone 'Asia/Almaty'
from unnest(array[
  current_setting('test.booking_staff_a1')::uuid,
  current_setting('test.booking_staff_a2')::uuid,
  current_setting('test.booking_staff_inactive')::uuid,
  current_setting('test.booking_staff_unassigned')::uuid
]) as staff_id;
insert into public.staff_schedule_exceptions (organization_id, staff_member_id, exception_type, starts_at, ends_at)
values (
  current_setting('test.booking_org_a')::uuid,
  current_setting('test.booking_staff_a1')::uuid,
  'temporary_unavailability',
  (current_setting('test.booking_local_date')::date + time '15:00') at time zone 'Asia/Almaty',
  (current_setting('test.booking_local_date')::date + time '16:00') at time zone 'Asia/Almaty'
);

select lives_ok(
  format($sql$select public.create_confirmed_booking(%L::uuid, %L::uuid, %L::timestamptz, ' Amina ', '8 (701) 123-45-67', ' first ', '30000000-0000-4000-8000-000000000101'::uuid)$sql$,
    current_setting('test.booking_service_a'), current_setting('test.booking_staff_a1'), current_setting('test.booking_start_10')),
  'owner creates valid booking'
);
select set_config('test.booking_first', (select id::text from public.bookings where idempotency_key = '30000000-0000-4000-8000-000000000101'), true);
select is((select status::text from public.bookings where id = current_setting('test.booking_first')::uuid), 'confirmed', 'booking is immediately confirmed');
select is((select phone_e164 from public.customers where organization_id = current_setting('test.booking_org_a')::uuid), '+77011234567', 'customer phone is normalized');
select results_eq(
  format($sql$select (public.create_confirmed_booking(%L::uuid, %L::uuid, %L::timestamptz, 'Amina', '+77011234567', 'second', '30000000-0000-4000-8000-000000000102'::uuid)).customer_id$sql$,
    current_setting('test.booking_service_a'), current_setting('test.booking_staff_a1'), current_setting('test.booking_start_11')),
  format($sql$select customer_id from public.bookings where id = %L::uuid$sql$, current_setting('test.booking_first')),
  'same normalized phone reuses tenant customer'
);
select set_config('test.booking_adjacent', (select id::text from public.bookings where idempotency_key = '30000000-0000-4000-8000-000000000102'), true);
select is((select count(*) from public.customers where organization_id = current_setting('test.booking_org_a')::uuid), 1::bigint, 'customer deduplication is tenant scoped');
select is((select price_minor_snapshot from public.bookings where id = current_setting('test.booking_first')::uuid), 12000::bigint, 'price snapshot is database derived');
select is((select duration_minutes_snapshot from public.bookings where id = current_setting('test.booking_first')::uuid), 60, 'duration snapshot is database derived');
select is((select service_name_ru_snapshot from public.bookings where id = current_setting('test.booking_first')::uuid), 'Стрижка', 'RU name snapshot is database derived');
select is((select service_name_kk_snapshot from public.bookings where id = current_setting('test.booking_first')::uuid), 'Шаш қию', 'KK name snapshot is database derived');
select is((select customer_name_snapshot from public.bookings where id = current_setting('test.booking_first')::uuid), 'Amina', 'customer snapshot is trimmed');

select throws_ok(
  format($sql$select public.create_confirmed_booking(%L::uuid, %L::uuid, (%L::timestamptz + interval '30 minutes'), 'Overlap', '+77010000001', null, gen_random_uuid())$sql$,
    current_setting('test.booking_service_a'), current_setting('test.booking_staff_a1'), current_setting('test.booking_start_10')),
  '23P01', null, 'same-staff overlap is rejected'
);
select lives_ok(
  format($sql$select public.create_confirmed_booking(%L::uuid, %L::uuid, %L::timestamptz, 'Other Staff', '+77010000002', null, '30000000-0000-4000-8000-000000000103'::uuid)$sql$,
    current_setting('test.booking_service_a'), current_setting('test.booking_staff_a2'), current_setting('test.booking_start_10')),
  'different staff may overlap'
);
select set_config('test.booking_other_staff', (select id::text from public.bookings where idempotency_key = '30000000-0000-4000-8000-000000000103'), true);

select throws_ok(format($sql$select public.create_confirmed_booking(%L::uuid, %L::uuid, %L::timestamptz, 'Inactive Service', '+77010000003', null, gen_random_uuid())$sql$, current_setting('test.booking_service_inactive'), current_setting('test.booking_staff_a1'), current_setting('test.booking_start_12')), 'P0002', null, 'inactive service is rejected');
select throws_ok(format($sql$select public.create_confirmed_booking(%L::uuid, %L::uuid, %L::timestamptz, 'Inactive Staff', '+77010000004', null, gen_random_uuid())$sql$, current_setting('test.booking_service_a'), current_setting('test.booking_staff_inactive'), current_setting('test.booking_start_12')), 'P0002', null, 'inactive staff is rejected');
select throws_ok(format($sql$select public.create_confirmed_booking(%L::uuid, %L::uuid, %L::timestamptz, 'Unassigned', '+77010000005', null, gen_random_uuid())$sql$, current_setting('test.booking_service_a'), current_setting('test.booking_staff_unassigned'), current_setting('test.booking_start_12')), 'P0002', null, 'unassigned staff and service are rejected');
select throws_ok(format($sql$select public.create_confirmed_booking(%L::uuid, %L::uuid, %L::timestamptz, 'Cross Tenant', '+77010000006', null, gen_random_uuid())$sql$, current_setting('test.booking_service_b'), current_setting('test.booking_staff_a1'), current_setting('test.booking_start_12')), 'P0002', null, 'cross-tenant service/staff pair is rejected');
select throws_ok(format($sql$select public.create_confirmed_booking(%L::uuid, %L::uuid, ((current_setting('test.booking_local_date')::date + time '08:00') at time zone 'Asia/Almaty'), 'Outside', '+77010000007', null, gen_random_uuid())$sql$, current_setting('test.booking_service_a'), current_setting('test.booking_staff_a1')), 'P0001', null, 'outside working hours is rejected');
select throws_ok(format($sql$select public.create_confirmed_booking(%L::uuid, %L::uuid, %L::timestamptz, 'Blocked', '+77010000008', null, gen_random_uuid())$sql$, current_setting('test.booking_service_a'), current_setting('test.booking_staff_a1'), current_setting('test.booking_start_15')), 'P0001', null, 'blocking exception is rejected');
select throws_ok(format($sql$select public.create_confirmed_booking(%L::uuid, %L::uuid, date_trunc('hour', now()) + interval '15 minutes', 'Lead', '+77010000009', null, gen_random_uuid())$sql$, current_setting('test.booking_service_a'), current_setting('test.booking_staff_a1')), '22023', null, 'lead time is rejected');
select throws_ok(format($sql$select public.create_confirmed_booking(%L::uuid, %L::uuid, (((now() at time zone 'Asia/Almaty')::date + 61 + time '10:00') at time zone 'Asia/Almaty'), 'Window', '+77010000010', null, gen_random_uuid())$sql$, current_setting('test.booking_service_a'), current_setting('test.booking_staff_a1')), '22023', null, 'beyond 60-day window is rejected');

select lives_ok(format($sql$select public.cancel_booking(%L::uuid, ' Client request ')$sql$, current_setting('test.booking_first')), 'owner cancels booking');
select is((select status::text from public.bookings where id = current_setting('test.booking_first')::uuid), 'cancelled', 'cancelled status is stored');
select ok((select cancelled_at is not null and cancellation_reason = 'Client request' from public.bookings where id = current_setting('test.booking_first')::uuid), 'cancellation metadata is stored and trimmed');
select lives_ok(format($sql$select public.create_confirmed_booking(%L::uuid, %L::uuid, %L::timestamptz, 'Replacement', '+77010000011', null, '30000000-0000-4000-8000-000000000104'::uuid)$sql$, current_setting('test.booking_service_a'), current_setting('test.booking_staff_a1'), current_setting('test.booking_start_10')), 'cancelled booking releases interval');
select set_config('test.booking_replacement', (select id::text from public.bookings where idempotency_key = '30000000-0000-4000-8000-000000000104'), true);
select throws_ok(format($sql$select public.reschedule_booking(%L::uuid, %L::timestamptz)$sql$, current_setting('test.booking_replacement'), current_setting('test.booking_start_11')), '23P01', null, 'reschedule into occupied slot fails');
select is((select (public.reschedule_booking(current_setting('test.booking_replacement')::uuid, current_setting('test.booking_start_12')::timestamptz)).id), current_setting('test.booking_replacement')::uuid, 'reschedule preserves booking ID');
select is((select start_at from public.bookings where id = current_setting('test.booking_replacement')::uuid), current_setting('test.booking_start_12')::timestamptz, 'reschedule stores validated interval');

select lives_ok(format($sql$select public.complete_booking(%L::uuid)$sql$, current_setting('test.booking_adjacent')), 'completed transition works');
select is((select status::text from public.bookings where id = current_setting('test.booking_adjacent')::uuid), 'completed', 'completed status persists');
select lives_ok(format($sql$select public.mark_booking_no_show(%L::uuid)$sql$, current_setting('test.booking_other_staff')), 'no-show transition works');
select is((select status::text from public.bookings where id = current_setting('test.booking_other_staff')::uuid), 'no_show', 'no-show status persists');
select throws_ok(format($sql$select public.cancel_booking(%L::uuid, null)$sql$, current_setting('test.booking_adjacent')), 'P0001', null, 'terminal booking cannot transition again');
select throws_ok(format($sql$select public.reschedule_booking(%L::uuid, %L::timestamptz)$sql$, current_setting('test.booking_adjacent'), current_setting('test.booking_start_13')), 'P0001', null, 'terminal booking cannot be rescheduled');

reset role;
update public.services set price_minor = 13000, duration_minutes = 75 where id = current_setting('test.booking_service_a')::uuid;
update public.customers set name = 'Changed Customer' where id = (select customer_id from public.bookings where id = current_setting('test.booking_first')::uuid);
select ok((select price_minor_snapshot = 12000 and duration_minutes_snapshot = 60 from public.bookings where id = current_setting('test.booking_first')::uuid), 'service edits do not change snapshots');
select is((select customer_name_snapshot from public.bookings where id = current_setting('test.booking_first')::uuid), 'Amina', 'customer edits do not change snapshot');
select throws_ok(format($sql$update public.bookings set price_minor_snapshot = 1 where id = %L::uuid$sql$, current_setting('test.booking_first')), 'P0001', null, 'booking snapshots are immutable');
select throws_ok(format($sql$update public.customers set organization_id = %L::uuid where id = (select customer_id from public.bookings where id = %L::uuid)$sql$, current_setting('test.booking_org_b'), current_setting('test.booking_first')), 'P0001', null, 'customer tenant ownership is immutable');
select throws_ok(format($sql$update public.bookings set organization_id = %L::uuid where id = %L::uuid$sql$, current_setting('test.booking_org_b'), current_setting('test.booking_first')), 'P0001', null, 'booking tenant ownership is immutable');
select throws_ok(format($sql$update public.bookings set cancellation_reason = 'Changed' where id = %L::uuid$sql$, current_setting('test.booking_first')), 'P0001', null, 'terminal cancellation metadata is immutable');

set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-0000000000c3', true);
select ok((select count(*) > 0 from public.bookings), 'active member reads same-tenant bookings');
select ok((select count(*) > 0 from public.customers), 'active member reads same-tenant customers');
select throws_ok(format($sql$select public.cancel_booking(%L::uuid, null)$sql$, current_setting('test.booking_replacement')), 'P0002', null, 'non-owner cannot mutate booking');

select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-0000000000d4', true);
select is((select count(*) from public.bookings), 0::bigint, 'inactive member cannot read bookings');
select is((select count(*) from public.customers), 0::bigint, 'inactive member cannot read customers');

select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-0000000000b2', true);
insert into public.staff_schedule_exceptions (organization_id, staff_member_id, exception_type, starts_at, ends_at)
values (current_setting('test.booking_org_b')::uuid, current_setting('test.booking_staff_b')::uuid, 'special_working_hours', (current_setting('test.booking_local_date')::date + time '09:00') at time zone 'Asia/Almaty', (current_setting('test.booking_local_date')::date + time '18:00') at time zone 'Asia/Almaty');
select lives_ok(format($sql$select public.create_confirmed_booking(%L::uuid, %L::uuid, %L::timestamptz, 'Tenant B', '+77011234567', null, '30000000-0000-4000-8000-000000000105'::uuid)$sql$, current_setting('test.booking_service_b'), current_setting('test.booking_staff_b'), current_setting('test.booking_start_10')), 'same phone creates separate customer in another tenant');
select is((select count(*) from public.customers), 1::bigint, 'tenant B sees only its customer');
select is((select count(*) from public.bookings), 1::bigint, 'non-member cannot read tenant A bookings');

reset role;
select throws_ok(
  format(
    $sql$
      insert into public.bookings (
        organization_id, customer_id, service_id, staff_member_id,
        start_at, end_at, timezone_snapshot, status, source,
        price_minor_snapshot, duration_minutes_snapshot, currency_snapshot,
        service_name_ru_snapshot, service_name_kk_snapshot,
        customer_name_snapshot, customer_phone_snapshot, idempotency_key
      ) values (
        %L::uuid,
        (select id from public.customers where organization_id = %L::uuid limit 1),
        %L::uuid, %L::uuid,
        %L::timestamptz, %L::timestamptz + interval '60 minutes',
        'Asia/Almaty', 'confirmed', 'dashboard', 12000, 60, 'KZT',
        'Cross tenant RU', 'Cross tenant KK', 'Cross tenant customer',
        '+77019999999', gen_random_uuid()
      )
    $sql$,
    current_setting('test.booking_org_a'),
    current_setting('test.booking_org_b'),
    current_setting('test.booking_service_a'),
    current_setting('test.booking_staff_a1'),
    current_setting('test.booking_start_13'),
    current_setting('test.booking_start_13')
  ),
  '23503', null, 'cross-tenant customer reference is rejected by composite FK'
);

set local role anon;
select throws_ok('select * from public.bookings', '42501', null, 'anon cannot read bookings');
select throws_ok('select * from public.customers', '42501', null, 'anon cannot read customers');
select throws_ok(format($sql$select public.create_confirmed_booking(%L::uuid, %L::uuid, %L::timestamptz, 'Anon', '+77010000012', null, gen_random_uuid())$sql$, current_setting('test.booking_service_a'), current_setting('test.booking_staff_a1'), current_setting('test.booking_start_13')), '42501', null, 'anon cannot execute booking creation');

reset role;
select ok(not has_table_privilege('authenticated', 'public.bookings', 'INSERT'), 'authenticated has no direct booking insert');
select ok(not has_table_privilege('authenticated', 'public.bookings', 'UPDATE'), 'authenticated has no direct booking update');
select ok(not has_table_privilege('authenticated', 'public.customers', 'INSERT'), 'authenticated has no direct customer insert');
select ok(not has_function_privilege('anon', 'public.create_confirmed_booking(uuid,uuid,timestamptz,text,text,text,uuid)', 'EXECUTE'), 'anon has no create RPC execute');
select ok(has_function_privilege('authenticated', 'public.create_confirmed_booking(uuid,uuid,timestamptz,text,text,text,uuid)', 'EXECUTE'), 'authenticated can invoke guarded create RPC');
select ok(not has_function_privilege('authenticated', 'private.transition_booking(uuid,public.booking_status,text)', 'EXECUTE'), 'private transition is not executable by authenticated');
select ok(not has_function_privilege('authenticated', 'private.create_confirmed_booking_core(uuid,uuid,uuid,timestamptz,text,text,text,uuid,public.booking_source,uuid)', 'EXECUTE'), 'private booking core is not executable by authenticated');
select is((select count(*) from public.bookings where status = 'cancelled' and start_at < current_setting('test.booking_start_11')::timestamptz and end_at > current_setting('test.booking_start_10')::timestamptz), 1::bigint, 'cancelled booking remains historical but is identifiable as non-blocking');
select is((select count(*) from public.bookings where status in ('confirmed', 'completed', 'no_show') and start_at < current_setting('test.booking_start_13')::timestamptz and end_at > current_setting('test.booking_start_12')::timestamptz), 1::bigint, 'blocking conflict query returns relevant booking');

select * from finish(true);
rollback;
