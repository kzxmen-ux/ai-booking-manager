begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select no_plan();

insert into auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values
  (
    '20000000-0000-4000-8000-0000000000a1',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'schedule-owner-a@example.test',
    'not-used-in-test',
    now(),
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '20000000-0000-4000-8000-0000000000b2',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'schedule-owner-b@example.test',
    'not-used-in-test',
    now(),
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '20000000-0000-4000-8000-0000000000c3',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'schedule-member-a@example.test',
    'not-used-in-test',
    now(),
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '20000000-0000-4000-8000-0000000000d4',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'schedule-inactive-a@example.test',
    'not-used-in-test',
    now(),
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  );

select ok(
  (select relrowsecurity from pg_class where oid = 'public.staff_working_hours'::regclass),
  'staff_working_hours has RLS enabled'
);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.staff_schedule_exceptions'::regclass),
  'staff_schedule_exceptions has RLS enabled'
);

select is(
  (
    select enum_range(null::public.staff_schedule_exception_type)::text
  ),
  '{day_off,vacation,temporary_unavailability,special_working_hours}',
  'unified exception enum has exactly the approved values'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-0000000000a1', true);
select set_config(
  'test.schedule_organization_a_id',
  public.create_organization('Schedule Organization A', 'Owner A')::text,
  true
);

select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-0000000000b2', true);
select set_config(
  'test.schedule_organization_b_id',
  public.create_organization('Schedule Organization B', 'Owner B')::text,
  true
);

reset role;

insert into public.organization_members (organization_id, user_id, role, status)
values
  (
    current_setting('test.schedule_organization_a_id')::uuid,
    '20000000-0000-4000-8000-0000000000c3',
    'staff',
    'active'
  ),
  (
    current_setting('test.schedule_organization_a_id')::uuid,
    '20000000-0000-4000-8000-0000000000d4',
    'staff',
    'inactive'
  );

set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-0000000000a1', true);

select set_config(
  'test.schedule_service_a_id',
  public.create_service(
    current_setting('test.schedule_organization_a_id')::uuid,
    50,
    10000,
    true,
    'Service A RU',
    null,
    'Service A KK',
    null
  )::text,
  true
);

with inserted as (
  insert into public.staff_members (organization_id, display_name, is_active)
  values (
    current_setting('test.schedule_organization_a_id')::uuid,
    'Schedule Staff A',
    true
  )
  returning id
)
select set_config('test.schedule_staff_a_id', id::text, true) from inserted;

insert into public.staff_services (organization_id, staff_member_id, service_id, is_active)
values (
  current_setting('test.schedule_organization_a_id')::uuid,
  current_setting('test.schedule_staff_a_id')::uuid,
  current_setting('test.schedule_service_a_id')::uuid,
  true
);

select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-0000000000b2', true);

with inserted as (
  insert into public.staff_members (organization_id, display_name, is_active)
  values (
    current_setting('test.schedule_organization_b_id')::uuid,
    'Schedule Staff B',
    true
  )
  returning id
)
select set_config('test.schedule_staff_b_id', id::text, true) from inserted;

select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-0000000000a1', true);

select is(
  public.replace_staff_weekly_schedule(
    current_setting('test.schedule_staff_a_id')::uuid,
    '[
      {"day_of_week": 1, "start_time": "09:00", "end_time": "13:00"},
      {"day_of_week": 1, "start_time": "13:00", "end_time": "18:00"},
      {"day_of_week": 2, "start_time": "10:00", "end_time": "16:00"}
    ]'::jsonb
  ),
  3,
  'owner atomically creates multiple and adjacent weekly intervals'
);

select is(
  (select count(*) from public.staff_working_hours),
  3::bigint,
  'owner can read all stored weekly intervals'
);

select throws_ok(
  format(
    $sql$
      select public.replace_staff_weekly_schedule(
        %L::uuid,
        '[
          {"day_of_week": 1, "start_time": "09:00", "end_time": "13:00"},
          {"day_of_week": 1, "start_time": "12:30", "end_time": "18:00"}
        ]'::jsonb
      )
    $sql$,
    current_setting('test.schedule_staff_a_id')
  ),
  '23P01',
  null,
  'database rejects overlapping recurring intervals'
);

select throws_ok(
  format(
    $sql$
      insert into public.staff_working_hours (
        organization_id, staff_member_id, day_of_week, start_time, end_time
      ) values (%L::uuid, %L::uuid, 3, '12:00', '11:00')
    $sql$,
    current_setting('test.schedule_organization_a_id'),
    current_setting('test.schedule_staff_a_id')
  ),
  '23514',
  null,
  'database rejects invalid weekly time ranges'
);

select throws_ok(
  format(
    $sql$
      insert into public.staff_working_hours (
        organization_id, staff_member_id, day_of_week, start_time, end_time
      ) values (%L::uuid, %L::uuid, 3, '09:00:30', '10:00')
    $sql$,
    current_setting('test.schedule_organization_a_id'),
    current_setting('test.schedule_staff_a_id')
  ),
  '23514',
  null,
  'database rejects sub-minute weekly values'
);

with inserted as (
  insert into public.staff_schedule_exceptions (
    organization_id,
    staff_member_id,
    exception_type,
    starts_at,
    ends_at,
    reason
  ) values (
    current_setting('test.schedule_organization_a_id')::uuid,
    current_setting('test.schedule_staff_a_id')::uuid,
    'special_working_hours',
    '2026-08-03 05:00:00+00',
    '2026-08-03 08:00:00+00',
    'Special morning'
  )
  returning id
)
select set_config('test.schedule_special_exception_id', id::text, true) from inserted;

select ok(
  current_setting('test.schedule_special_exception_id', true) is not null,
  'owner creates special working hours'
);

select throws_ok(
  format(
    $sql$
      insert into public.staff_schedule_exceptions (
        organization_id, staff_member_id, exception_type, starts_at, ends_at
      ) values (%L::uuid, %L::uuid, 'special_working_hours',
        '2026-08-03 07:00:00+00', '2026-08-03 09:00:00+00')
    $sql$,
    current_setting('test.schedule_organization_a_id'),
    current_setting('test.schedule_staff_a_id')
  ),
  '23P01',
  null,
  'database rejects overlapping special working hours'
);

select lives_ok(
  format(
    $sql$
      insert into public.staff_schedule_exceptions (
        organization_id, staff_member_id, exception_type, starts_at, ends_at
      ) values (%L::uuid, %L::uuid, 'special_working_hours',
        '2026-08-03 08:00:00+00', '2026-08-03 10:00:00+00')
    $sql$,
    current_setting('test.schedule_organization_a_id'),
    current_setting('test.schedule_staff_a_id')
  ),
  'adjacent special working hours are allowed'
);

select lives_ok(
  format(
    $sql$
      insert into public.staff_schedule_exceptions (
        organization_id, staff_member_id, exception_type, starts_at, ends_at
      ) values
        (%L::uuid, %L::uuid, 'vacation',
          '2026-08-04 04:00:00+00', '2026-08-04 10:00:00+00'),
        (%L::uuid, %L::uuid, 'temporary_unavailability',
          '2026-08-04 06:00:00+00', '2026-08-04 12:00:00+00')
    $sql$,
    current_setting('test.schedule_organization_a_id'),
    current_setting('test.schedule_staff_a_id'),
    current_setting('test.schedule_organization_a_id'),
    current_setting('test.schedule_staff_a_id')
  ),
  'overlapping blocking exceptions are allowed'
);

select throws_ok(
  format(
    $sql$
      insert into public.staff_schedule_exceptions (
        organization_id, staff_member_id, exception_type, starts_at, ends_at
      ) values (%L::uuid, %L::uuid, 'special_working_hours',
        '2026-08-05 18:30:00+00', '2026-08-06 06:00:00+00')
    $sql$,
    current_setting('test.schedule_organization_a_id'),
    current_setting('test.schedule_staff_a_id')
  ),
  '23514',
  null,
  'special working hours cannot span two Asia/Almaty local dates'
);

select throws_ok(
  format(
    $sql$
      insert into public.staff_working_hours (
        organization_id, staff_member_id, day_of_week, start_time, end_time
      ) values (%L::uuid, %L::uuid, 4, '09:00', '10:00')
    $sql$,
    current_setting('test.schedule_organization_a_id'),
    current_setting('test.schedule_staff_b_id')
  ),
  '23503',
  null,
  'composite foreign key rejects a cross-tenant Staff reference'
);

select throws_ok(
  format(
    $sql$
      update public.staff_working_hours
      set organization_id = %L::uuid
      where staff_member_id = %L::uuid
    $sql$,
    current_setting('test.schedule_organization_b_id'),
    current_setting('test.schedule_staff_a_id')
  ),
  '42501',
  null,
  'authenticated clients cannot reassign schedule tenant ownership'
);

select throws_ok(
  format(
    $sql$
      update public.staff_schedule_exceptions
      set staff_member_id = %L::uuid
      where id = %L::uuid
    $sql$,
    current_setting('test.schedule_staff_b_id'),
    current_setting('test.schedule_special_exception_id')
  ),
  '42501',
  null,
  'authenticated clients cannot reassign exception Staff ownership'
);

select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-0000000000c3', true);

select is(
  (select count(*) from public.staff_working_hours),
  3::bigint,
  'active non-owner member can read weekly schedule'
);

select ok(
  (select count(*) from public.staff_schedule_exceptions) >= 4,
  'active non-owner member can read schedule exceptions'
);

select throws_ok(
  format(
    $sql$
      insert into public.staff_working_hours (
        organization_id, staff_member_id, day_of_week, start_time, end_time
      ) values (%L::uuid, %L::uuid, 5, '09:00', '10:00')
    $sql$,
    current_setting('test.schedule_organization_a_id'),
    current_setting('test.schedule_staff_a_id')
  ),
  '42501',
  null,
  'non-owner cannot insert weekly hours'
);

select throws_ok(
  format(
    $sql$select public.replace_staff_weekly_schedule(%L::uuid, '[]'::jsonb)$sql$,
    current_setting('test.schedule_staff_a_id')
  ),
  '42501',
  null,
  'non-owner cannot execute schedule replacement'
);

with deleted as (
  delete from public.staff_schedule_exceptions
  where id = current_setting('test.schedule_special_exception_id')::uuid
  returning id
)
select is(
  (select count(*) from deleted),
  0::bigint,
  'non-owner cannot delete an exception'
);

select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-0000000000b2', true);

select is(
  (select count(*) from public.staff_working_hours),
  0::bigint,
  'non-member cannot read another tenant weekly schedule'
);

select is(
  (select count(*) from public.staff_schedule_exceptions),
  0::bigint,
  'non-member cannot read another tenant exceptions'
);

select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-0000000000d4', true);

select is(
  (select count(*) from public.staff_working_hours),
  0::bigint,
  'inactive member cannot read weekly schedule'
);

select is(
  (select count(*) from public.staff_schedule_exceptions),
  0::bigint,
  'inactive member cannot read exceptions'
);

select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-0000000000a1', true);

select lives_ok(
  format(
    $sql$delete from public.staff_schedule_exceptions where id = %L::uuid$sql$,
    current_setting('test.schedule_special_exception_id')
  ),
  'owner can permanently delete an exception'
);

select is(
  '2026-08-03 09:00:00'::timestamp at time zone 'Asia/Almaty',
  '2026-08-03 04:00:00+00'::timestamptz,
  'database timezone conversion uses Asia/Almaty explicitly'
);

select ok(
  has_table_privilege('authenticated', 'public.staff_working_hours', 'SELECT'),
  'authenticated has explicit weekly schedule SELECT grant'
);

select ok(
  not has_table_privilege('anon', 'public.staff_working_hours', 'SELECT'),
  'anon has no weekly schedule SELECT grant'
);

select ok(
  not has_table_privilege('anon', 'public.staff_schedule_exceptions', 'DELETE'),
  'anon has no exception DELETE grant'
);

select ok(
  not has_function_privilege(
    'anon',
    'public.replace_staff_weekly_schedule(uuid,jsonb)',
    'EXECUTE'
  ),
  'anon cannot execute schedule replacement RPC'
);

set local role anon;

select throws_ok(
  $$select * from public.staff_working_hours$$,
  '42501',
  null,
  'anonymous requests cannot read weekly schedule'
);

select throws_ok(
  $$select * from public.staff_schedule_exceptions$$,
  '42501',
  null,
  'anonymous requests cannot read exceptions'
);

select throws_ok(
  format(
    $sql$select public.replace_staff_weekly_schedule(%L::uuid, '[]'::jsonb)$sql$,
    current_setting('test.schedule_staff_a_id')
  ),
  '42501',
  null,
  'anonymous requests cannot execute schedule replacement'
);

select * from finish();
rollback;
