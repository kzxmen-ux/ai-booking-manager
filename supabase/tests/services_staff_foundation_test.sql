begin;

select plan(50);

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
    '10000000-0000-4000-8000-0000000000a1',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'catalog-owner-a@example.test',
    'not-used-in-test',
    now(),
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '10000000-0000-4000-8000-0000000000b2',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'catalog-owner-b@example.test',
    'not-used-in-test',
    now(),
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '10000000-0000-4000-8000-0000000000c3',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'catalog-admin-a@example.test',
    'not-used-in-test',
    now(),
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '10000000-0000-4000-8000-0000000000d4',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'catalog-staff-a@example.test',
    'not-used-in-test',
    now(),
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '10000000-0000-4000-8000-0000000000e5',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'catalog-inactive-a@example.test',
    'not-used-in-test',
    now(),
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  );

select ok(
  (select relrowsecurity from pg_class where oid = 'public.services'::regclass),
  'services has RLS enabled'
);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.service_translations'::regclass),
  'service_translations has RLS enabled'
);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.staff_members'::regclass),
  'staff_members has RLS enabled'
);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.staff_services'::regclass),
  'staff_services has RLS enabled'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-0000000000a1', true);
select set_config(
  'test.organization_a_id',
  public.create_organization('Catalog Organization A', 'Owner A')::text,
  true
);

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-0000000000b2', true);
select set_config(
  'test.organization_b_id',
  public.create_organization('Catalog Organization B', 'Owner B')::text,
  true
);

reset role;

insert into public.organization_members (organization_id, user_id, role, status)
values
  (
    current_setting('test.organization_a_id')::uuid,
    '10000000-0000-4000-8000-0000000000c3',
    'admin',
    'active'
  ),
  (
    current_setting('test.organization_a_id')::uuid,
    '10000000-0000-4000-8000-0000000000d4',
    'staff',
    'active'
  ),
  (
    current_setting('test.organization_a_id')::uuid,
    '10000000-0000-4000-8000-0000000000e5',
    'staff',
    'inactive'
  );

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-0000000000b2', true);

select set_config(
  'test.service_b_id',
  public.create_service(
    current_setting('test.organization_b_id')::uuid,
    45,
    9000,
    true,
    'Service B RU',
    null,
    'Service B KK',
    null
  )::text,
  true
);

with inserted as (
  insert into public.staff_members (
    organization_id,
    display_name,
    role_title,
    phone_e164,
    is_active
  )
  values (
    current_setting('test.organization_b_id')::uuid,
    'Staff B',
    'Barber',
    null,
    true
  )
  returning id
)
select set_config('test.staff_b_id', id::text, true)
from inserted;

select set_config(
  'test.membership_b_id',
  (
    select id::text
    from public.organization_members
    where organization_id = current_setting('test.organization_b_id')::uuid
      and user_id = '10000000-0000-4000-8000-0000000000b2'
  ),
  true
);

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-0000000000a1', true);

select lives_ok(
  format(
    $sql$
      select public.create_service(
        %L::uuid,
        60,
        12000,
        true,
        'Haircut',
        'Localized description',
        'Shash qiyu',
        null
      )
    $sql$,
    current_setting('test.organization_a_id')
  ),
  'owner can create a service with both translations'
);

select set_config(
  'test.service_a_id',
  (
    select id::text
    from public.services
    where organization_id = current_setting('test.organization_a_id')::uuid
  ),
  true
);

select is(
  (
    select count(*)
    from public.service_translations
    where service_id = current_setting('test.service_a_id')::uuid
  ),
  2::bigint,
  'service creation stores exactly one ru and one kk translation'
);

select throws_ok(
  format(
    $sql$select public.create_service(%L::uuid, 4, 1000, false, 'RU', null, 'KK', null)$sql$,
    current_setting('test.organization_a_id')
  ),
  '23514',
  null,
  'duration below five minutes is rejected'
);

select throws_ok(
  format(
    $sql$select public.create_service(%L::uuid, 721, 1000, false, 'RU', null, 'KK', null)$sql$,
    current_setting('test.organization_a_id')
  ),
  '23514',
  null,
  'duration above 720 minutes is rejected'
);

select throws_ok(
  format(
    $sql$select public.create_service(%L::uuid, 30, -1, false, 'RU', null, 'KK', null)$sql$,
    current_setting('test.organization_a_id')
  ),
  '23514',
  null,
  'negative price is rejected'
);

select throws_ok(
  format(
    $sql$
      insert into public.services (
        organization_id,
        duration_minutes,
        price_minor,
        currency
      ) values (%L::uuid, 30, 1000, 'USD')
    $sql$,
    current_setting('test.organization_a_id')
  ),
  '23514',
  null,
  'non-KZT currency is rejected'
);

set constraints services_require_localized_names immediate;

select throws_ok(
  format(
    $sql$
      insert into public.services (
        organization_id,
        duration_minutes,
        price_minor,
        is_active
      ) values (%L::uuid, 30, 1000, true)
    $sql$,
    current_setting('test.organization_a_id')
  ),
  '23514',
  null,
  'active service without ru and kk translations is rejected'
);

set constraints services_require_localized_names deferred;

select throws_ok(
  format(
    $sql$
      insert into public.service_translations (
        organization_id,
        service_id,
        locale,
        name
      ) values (%L::uuid, %L::uuid, 'en', 'Invalid locale')
    $sql$,
    current_setting('test.organization_a_id'),
    current_setting('test.service_a_id')
  ),
  '23514',
  null,
  'invalid service locale is rejected'
);

select throws_ok(
  format(
    $sql$
      insert into public.service_translations (
        organization_id,
        service_id,
        locale,
        name
      ) values (%L::uuid, %L::uuid, 'ru', 'Cross tenant translation')
    $sql$,
    current_setting('test.organization_a_id'),
    current_setting('test.service_b_id')
  ),
  '23503',
  null,
  'translation cannot reference a service from another organization'
);

select throws_ok(
  format(
    $sql$
      insert into public.service_translations (
        organization_id,
        service_id,
        locale,
        name
      ) values (%L::uuid, %L::uuid, 'ru', 'Duplicate RU')
    $sql$,
    current_setting('test.organization_a_id'),
    current_setting('test.service_a_id')
  ),
  '23505',
  null,
  'duplicate translation locale is rejected'
);

with inserted as (
  insert into public.staff_members (
    organization_id,
    display_name,
    role_title,
    phone_e164,
    organization_member_id,
    is_active
  )
  values (
    current_setting('test.organization_a_id')::uuid,
    'Staff A',
    'Stylist',
    '+77001234567',
    (
      select id
      from public.organization_members
      where organization_id = current_setting('test.organization_a_id')::uuid
        and user_id = '10000000-0000-4000-8000-0000000000c3'
    ),
    true
  )
  returning id
)
select set_config('test.staff_a_id', id::text, true)
from inserted;

select ok(
  current_setting('test.staff_a_id', true) is not null,
  'owner can create staff linked to a membership in the same organization'
);

select throws_ok(
  format(
    $sql$
      insert into public.staff_members (
        organization_id,
        display_name,
        phone_e164
      ) values (%L::uuid, 'Invalid phone', '+123')
    $sql$,
    current_setting('test.organization_a_id')
  ),
  '23514',
  null,
  'invalid staff phone is rejected'
);

select throws_ok(
  format(
    $sql$
      insert into public.staff_members (
        organization_id,
        display_name,
        organization_member_id
      ) values (%L::uuid, 'Duplicate membership link', %L::uuid)
    $sql$,
    current_setting('test.organization_a_id'),
    (
      select organization_member_id::text
      from public.staff_members
      where id = current_setting('test.staff_a_id')::uuid
    )
  ),
  '23505',
  null,
  'one organization membership cannot link to multiple staff records'
);

select lives_ok(
  format(
    $sql$
      insert into public.staff_services (
        organization_id,
        staff_member_id,
        service_id
      ) values (%L::uuid, %L::uuid, %L::uuid)
    $sql$,
    current_setting('test.organization_a_id'),
    current_setting('test.staff_a_id'),
    current_setting('test.service_a_id')
  ),
  'owner can assign a same-tenant service to staff'
);

select throws_ok(
  format(
    $sql$
      insert into public.staff_services (
        organization_id,
        staff_member_id,
        service_id
      ) values (%L::uuid, %L::uuid, %L::uuid)
    $sql$,
    current_setting('test.organization_a_id'),
    current_setting('test.staff_a_id'),
    current_setting('test.service_a_id')
  ),
  '23505',
  null,
  'duplicate staff-service assignment is rejected'
);

select throws_ok(
  format(
    $sql$
      insert into public.staff_services (
        organization_id,
        staff_member_id,
        service_id
      ) values (%L::uuid, %L::uuid, %L::uuid)
    $sql$,
    current_setting('test.organization_a_id'),
    current_setting('test.staff_a_id'),
    current_setting('test.service_b_id')
  ),
  '23503',
  null,
  'cross-tenant staff-service assignment is rejected'
);

select throws_ok(
  format(
    $sql$
      insert into public.staff_members (
        organization_id,
        display_name,
        organization_member_id
      ) values (
        %L::uuid,
        'Cross tenant membership',
        %L::uuid
      )
    $sql$,
    current_setting('test.organization_a_id'),
    current_setting('test.membership_b_id')
  ),
  '23503',
  null,
  'staff membership link from another organization is rejected'
);

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-0000000000c3', true);

select is(
  (select count(*) from public.services),
  1::bigint,
  'active non-owner member can read organization services'
);

select is(
  (select count(*) from public.service_translations),
  2::bigint,
  'active non-owner member can read service translations'
);

select is(
  (select count(*) from public.staff_members),
  1::bigint,
  'active non-owner member can read organization staff'
);

select is(
  (select count(*) from public.staff_services),
  1::bigint,
  'active non-owner member can read staff-service assignments'
);

select throws_ok(
  format(
    $sql$select public.create_service(%L::uuid, 30, 5000, false, 'RU', null, 'KK', null)$sql$,
    current_setting('test.organization_a_id')
  ),
  '42501',
  null,
  'non-owner cannot create a service'
);

select throws_ok(
  format(
    $sql$
      insert into public.staff_members (organization_id, display_name)
      values (%L::uuid, 'Admin attempt')
    $sql$,
    current_setting('test.organization_a_id')
  ),
  '42501',
  null,
  'non-owner cannot create staff'
);

with updated as (
  update public.services
  set is_active = false
  where id = current_setting('test.service_a_id')::uuid
  returning id
)
select is(
  (select count(*) from updated),
  0::bigint,
  'non-owner cannot change service activation state'
);

with updated as (
  update public.staff_members
  set is_active = false
  where id = current_setting('test.staff_a_id')::uuid
  returning id
)
select is(
  (select count(*) from updated),
  0::bigint,
  'non-owner cannot change staff activation state'
);

with updated as (
  update public.staff_services
  set is_active = false
  where staff_member_id = current_setting('test.staff_a_id')::uuid
    and service_id = current_setting('test.service_a_id')::uuid
  returning service_id
)
select is(
  (select count(*) from updated),
  0::bigint,
  'non-owner cannot change assignment activation state'
);

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-0000000000a1', true);

with updated as (
  update public.services
  set is_active = false
  where id = current_setting('test.service_a_id')::uuid
  returning id
)
select is(
  (select count(*) from updated),
  1::bigint,
  'owner can change service activation state'
);

with updated as (
  update public.staff_members
  set is_active = false
  where id = current_setting('test.staff_a_id')::uuid
  returning id
)
select is(
  (select count(*) from updated),
  1::bigint,
  'owner can change staff activation state'
);

select throws_ok(
  format(
    $sql$
      update public.services
      set organization_id = %L::uuid
      where id = %L::uuid
    $sql$,
    current_setting('test.organization_b_id'),
    current_setting('test.service_a_id')
  ),
  '42501',
  null,
  'service organization ID cannot be reassigned through authenticated update'
);

select throws_ok(
  format(
    $sql$
      update public.staff_members
      set organization_id = %L::uuid
      where id = %L::uuid
    $sql$,
    current_setting('test.organization_b_id'),
    current_setting('test.staff_a_id')
  ),
  '42501',
  null,
  'staff organization ID cannot be reassigned through authenticated update'
);

select throws_ok(
  format(
    $sql$
      update public.staff_services
      set organization_id = %L::uuid
      where staff_member_id = %L::uuid
        and service_id = %L::uuid
    $sql$,
    current_setting('test.organization_b_id'),
    current_setting('test.staff_a_id'),
    current_setting('test.service_a_id')
  ),
  '42501',
  null,
  'assignment organization ID cannot be reassigned through authenticated update'
);

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-0000000000b2', true);

select is(
  (
    select count(*)
    from public.services
    where id = current_setting('test.service_a_id')::uuid
  ),
  0::bigint,
  'other tenant cannot read organization service'
);

select is(
  (
    select count(*)
    from public.service_translations
    where service_id = current_setting('test.service_a_id')::uuid
  ),
  0::bigint,
  'other tenant cannot read organization service translations'
);

select is(
  (
    select count(*)
    from public.staff_members
    where id = current_setting('test.staff_a_id')::uuid
  ),
  0::bigint,
  'other tenant cannot read organization staff'
);

select is(
  (
    select count(*)
    from public.staff_services
    where staff_member_id = current_setting('test.staff_a_id')::uuid
  ),
  0::bigint,
  'other tenant cannot read organization assignments'
);

with updated as (
  update public.services
  set price_minor = 1
  where id = current_setting('test.service_a_id')::uuid
  returning id
)
select is(
  (select count(*) from updated),
  0::bigint,
  'other tenant cannot update organization service'
);

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-0000000000e5', true);

select is((select count(*) from public.services), 0::bigint, 'inactive member cannot read services');
select is((select count(*) from public.service_translations), 0::bigint, 'inactive member cannot read translations');
select is((select count(*) from public.staff_members), 0::bigint, 'inactive member cannot read staff');
select is((select count(*) from public.staff_services), 0::bigint, 'inactive member cannot read assignments');

set local role anon;

select throws_ok(
  $$select * from public.services$$,
  '42501',
  null,
  'anonymous requests cannot read services'
);

select throws_ok(
  $$select * from public.service_translations$$,
  '42501',
  null,
  'anonymous requests cannot read service translations'
);

select throws_ok(
  $$select * from public.staff_members$$,
  '42501',
  null,
  'anonymous requests cannot read staff'
);

select throws_ok(
  $$select * from public.staff_services$$,
  '42501',
  null,
  'anonymous requests cannot read assignments'
);

select throws_ok(
  format(
    $sql$select public.create_service(%L::uuid, 30, 1000, false, 'RU', null, 'KK', null)$sql$,
    current_setting('test.organization_a_id')
  ),
  '42501',
  null,
  'anonymous requests cannot execute service creation'
);

select throws_ok(
  format(
    $sql$
      select public.update_service(
        %L::uuid,
        %L::uuid,
        30,
        1000,
        false,
        'RU',
        null,
        'KK',
        null
      )
    $sql$,
    current_setting('test.organization_a_id'),
    current_setting('test.service_a_id')
  ),
  '42501',
  null,
  'anonymous requests cannot execute service updates'
);

select * from finish();
rollback;
