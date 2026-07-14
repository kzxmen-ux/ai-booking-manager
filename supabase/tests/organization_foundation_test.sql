begin;

select plan(31);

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
    '00000000-0000-0000-0000-0000000000a1',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'organization-a@example.test',
    'not-used-in-test',
    now(),
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-0000000000b2',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'organization-b@example.test',
    'not-used-in-test',
    now(),
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-0000000000c3',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'organization-c@example.test',
    'not-used-in-test',
    now(),
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-0000000000d4',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'organization-d@example.test',
    'not-used-in-test',
    now(),
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  );

select ok(
  (select relrowsecurity from pg_class where oid = 'public.profiles'::regclass),
  'profiles has RLS enabled'
);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.organizations'::regclass),
  'organizations has RLS enabled'
);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.organization_members'::regclass),
  'organization_members has RLS enabled'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true);

select ok(
  public.create_organization('Salon A', 'Aruzhan') is not null,
  'authenticated user creates an organization atomically'
);

select set_config(
  'test.organization_a_id',
  (select id::text from public.organizations where name = 'Salon A'),
  true
);

select is(
  (select display_name from public.profiles where user_id = auth.uid()),
  'Aruzhan',
  'organization creation creates the caller profile'
);

select is(
  (select count(*) from public.organizations),
  1::bigint,
  'organization creation creates exactly one organization'
);

select is(
  (select role::text from public.organization_members where user_id = auth.uid()),
  'owner',
  'organization creation creates an owner membership'
);

select is(
  (select status::text from public.organization_members where user_id = auth.uid()),
  'active',
  'organization creation creates an active membership'
);

select throws_ok(
  $$select public.create_organization('Salon A duplicate', null)$$,
  'P0001',
  'ORGANIZATION_ALREADY_EXISTS',
  'a user with an active membership cannot create another organization in MVP'
);

select is(
  (select count(*) from public.organization_members where user_id = auth.uid()),
  1::bigint,
  'duplicate creation leaves no extra membership'
);

select throws_ok(
  $$select private.create_organization('Direct private call', null)$$,
  '42501',
  null,
  'authenticated user cannot call the private organization bootstrap function'
);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b2', true);
select public.create_organization('Salon B', null);
select set_config(
  'test.organization_b_id',
  (select id::text from public.organizations where name = 'Salon B'),
  true
);

reset role;

insert into public.organization_members (organization_id, user_id, role, status)
values (
  current_setting('test.organization_b_id', true)::uuid,
  '00000000-0000-0000-0000-0000000000d4',
  'staff',
  'active'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b2', true);

select is(
  (
    select count(*)
    from public.organization_members
    where organization_id = current_setting('test.organization_b_id', true)::uuid
  ),
  2::bigint,
  'owner can read all memberships in their organization'
);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d4', true);

select is(
  (
    select count(*)
    from public.organization_members
    where organization_id = current_setting('test.organization_b_id', true)::uuid
  ),
  1::bigint,
  'non-owner can read only their own membership in their organization'
);

select is(
  (
    select count(*)
    from public.organization_members
    where organization_id = current_setting('test.organization_b_id', true)::uuid
      and user_id = '00000000-0000-0000-0000-0000000000b2'
  ),
  0::bigint,
  'non-owner cannot read the owner membership row'
);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b2', true);

update public.profiles
set display_name = 'Dana'
where user_id = auth.uid();

select is(
  (select display_name from public.profiles where user_id = auth.uid()),
  'Dana',
  'user can update only their editable profile field'
);

select is(
  (
    select count(*)
    from public.profiles
    where user_id = '00000000-0000-0000-0000-0000000000a1'
  ),
  0::bigint,
  'user cannot read another profile'
);

update public.profiles
set display_name = 'Attempted cross-tenant write'
where user_id = '00000000-0000-0000-0000-0000000000a1';

select is(
  (
    select count(*)
    from public.profiles
    where user_id = '00000000-0000-0000-0000-0000000000a1'
      and display_name = 'Attempted cross-tenant write'
  ),
  0::bigint,
  'user cannot update another profile'
);

select is(
  (
    select count(*)
    from public.organizations
    where id = current_setting('test.organization_a_id', true)::uuid
  ),
  0::bigint,
  'non-member cannot read another organization'
);

select is(
  (
    select count(*)
    from public.organization_members
    where organization_id = current_setting('test.organization_a_id', true)::uuid
  ),
  0::bigint,
  'non-member cannot read another organization memberships'
);

select throws_ok(
  $$
    insert into public.organization_members (organization_id, user_id, role, status)
    values (
      current_setting('test.organization_a_id', true)::uuid,
      auth.uid(),
      'owner',
      'active'
    )
  $$,
  '42501',
  null,
  'authenticated user cannot insert an arbitrary membership'
);

select throws_ok(
  $$
    update public.organizations
    set created_by_user_id = auth.uid()
    where id = current_setting('test.organization_b_id', true)::uuid
  $$,
  '42501',
  null,
  'owner cannot reassign organization creator'
);

select throws_ok(
  $$
    update public.organization_members
    set role = 'owner'
    where organization_id = current_setting('test.organization_b_id', true)::uuid
  $$,
  '42501',
  null,
  'user cannot change their own role'
);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c3', true);

select throws_ok(
  $$select public.create_organization(' invalid ', null)$$,
  '22023',
  'INVALID_ORGANIZATION_NAME',
  'invalid organization name fails before creating rows'
);

reset role;

create function private.test_force_organization_insert_failure()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  raise exception using errcode = 'P0001', message = 'TEST_ORGANIZATION_INSERT_FAILURE';
end;
$$;

create trigger organizations_test_force_insert_failure
before insert on public.organizations
for each row execute function private.test_force_organization_insert_failure();

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c3', true);

select throws_ok(
  $$select public.create_organization('Salon C', 'Amina')$$,
  'P0001',
  'TEST_ORGANIZATION_INSERT_FAILURE',
  'mid-transaction organization failure is returned'
);

reset role;

select is(
  (
    select count(*)
    from public.profiles
    where user_id = '00000000-0000-0000-0000-0000000000c3'
  ),
  0::bigint,
  'failed organization creation rolls back the profile'
);

select is(
  (
    select count(*)
    from public.organization_members
    where user_id = '00000000-0000-0000-0000-0000000000c3'
  ),
  0::bigint,
  'failed organization creation rolls back membership creation'
);

select is(
  (
    select count(*)
    from public.organizations
    where created_by_user_id = '00000000-0000-0000-0000-0000000000c3'
  ),
  0::bigint,
  'failed organization creation rolls back the organization'
);

set local role anon;

select throws_ok(
  $$select * from public.profiles$$,
  '42501',
  null,
  'unauthenticated requests cannot read profiles'
);

select throws_ok(
  $$select * from public.organizations$$,
  '42501',
  null,
  'unauthenticated requests cannot read organizations'
);

select throws_ok(
  $$select * from public.organization_members$$,
  '42501',
  null,
  'unauthenticated requests cannot read organization memberships'
);

select throws_ok(
  $$select public.create_organization('Anonymous attempt', null)$$,
  '42501',
  null,
  'unauthenticated requests cannot execute organization creation'
);

select * from finish();
rollback;
