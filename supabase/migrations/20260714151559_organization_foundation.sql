create schema if not exists private;

revoke all on schema private from public;

create type public.organization_member_role as enum ('owner', 'admin', 'staff');
create type public.organization_member_status as enum ('active', 'inactive');

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint profiles_display_name_is_trimmed check (
    display_name is null
    or (
      display_name = btrim(display_name)
      and char_length(display_name) between 1 and 80
    )
  )
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by_user_id uuid not null references auth.users (id),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint organizations_name_is_trimmed check (
    name = btrim(name)
    and char_length(name) between 1 and 160
  )
);

create table public.organization_members (
  id uuid not null default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.organization_member_role not null,
  status public.organization_member_status not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (id),
  constraint organization_members_organization_user_key unique (organization_id, user_id),
  constraint organization_members_organization_id_id_key unique (organization_id, id)
);

create index organizations_created_by_user_id_idx
  on public.organizations (created_by_user_id);

create index organization_members_active_user_id_idx
  on public.organization_members (user_id, organization_id)
  where status = 'active';

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create or replace function private.prevent_organization_creator_reassignment()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if new.created_by_user_id is distinct from old.created_by_user_id then
    raise exception using
      errcode = 'P0001',
      message = 'ORGANIZATION_CREATOR_IMMUTABLE';
  end if;

  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function private.set_updated_at();

create trigger organizations_set_updated_at
before update on public.organizations
for each row execute function private.set_updated_at();

create trigger organizations_prevent_creator_reassignment
before update on public.organizations
for each row execute function private.prevent_organization_creator_reassignment();

create trigger organization_members_set_updated_at
before update on public.organization_members
for each row execute function private.set_updated_at();

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;

create or replace function private.has_active_organization_membership(
  target_organization_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1
    from public.organization_members as membership
    where membership.organization_id = target_organization_id
      and membership.user_id = (select auth.uid())
      and membership.status = 'active'
  );
$$;

create or replace function private.has_owner_organization_membership(
  target_organization_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1
    from public.organization_members as membership
    where membership.organization_id = target_organization_id
      and membership.user_id = (select auth.uid())
      and membership.role = 'owner'
      and membership.status = 'active'
  );
$$;

create policy "profiles_select_own"
on public.profiles
for select
to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = user_id);

create policy "profiles_update_own"
on public.profiles
for update
to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = user_id)
with check ((select auth.uid()) is not null and (select auth.uid()) = user_id);

create policy "organizations_select_active_member"
on public.organizations
for select
to authenticated
using (
  (select auth.uid()) is not null
  and private.has_active_organization_membership(id)
);

create policy "organizations_update_owner"
on public.organizations
for update
to authenticated
using (
  (select auth.uid()) is not null
  and private.has_owner_organization_membership(id)
)
with check (
  (select auth.uid()) is not null
  and private.has_owner_organization_membership(id)
);

create policy "organization_members_select_active_member"
on public.organization_members
for select
to authenticated
using (
  (select auth.uid()) is not null
  and (
    user_id = (select auth.uid())
    or private.has_owner_organization_membership(organization_id)
  )
);

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.organizations from anon, authenticated;
revoke all on table public.organization_members from anon, authenticated;

grant select on table public.profiles to authenticated;
grant update (display_name) on table public.profiles to authenticated;
grant select on table public.organizations to authenticated;
grant update (name) on table public.organizations to authenticated;
grant select on table public.organization_members to authenticated;

create or replace function private.create_organization(
  p_name text,
  p_display_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, auth, private
as $$
declare
  actor_id uuid := (select auth.uid());
  normalized_name text := btrim(p_name);
  normalized_display_name text := nullif(btrim(p_display_name), '');
  new_organization_id uuid;
begin
  if actor_id is null then
    raise exception using errcode = '28000', message = 'AUTH_REQUIRED';
  end if;

  if p_name is null
    or p_name <> normalized_name
    or char_length(normalized_name) not between 1 and 160 then
    raise exception using errcode = '22023', message = 'INVALID_ORGANIZATION_NAME';
  end if;

  if p_display_name is not null
    and (
      p_display_name <> btrim(p_display_name)
      or char_length(normalized_display_name) not between 1 and 80
    ) then
    raise exception using errcode = '22023', message = 'INVALID_DISPLAY_NAME';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(actor_id::text, 0));

  if exists (
    select 1
    from public.organization_members as membership
    where membership.user_id = actor_id
      and membership.status = 'active'
  ) then
    raise exception using errcode = 'P0001', message = 'ORGANIZATION_ALREADY_EXISTS';
  end if;

  insert into public.profiles (user_id, display_name)
  values (actor_id, normalized_display_name)
  on conflict (user_id) do update
    set display_name = coalesce(excluded.display_name, profiles.display_name);

  insert into public.organizations (name, created_by_user_id)
  values (normalized_name, actor_id)
  returning id into new_organization_id;

  insert into public.organization_members (
    organization_id,
    user_id,
    role,
    status
  )
  values (
    new_organization_id,
    actor_id,
    'owner',
    'active'
  );

  return new_organization_id;
end;
$$;

create or replace function public.create_organization(
  p_name text,
  p_display_name text default null
)
returns uuid
language sql
security definer
set search_path = pg_catalog, private
as $$
  select private.create_organization(p_name, p_display_name);
$$;

revoke all on function private.set_updated_at() from public;
revoke all on function private.prevent_organization_creator_reassignment() from public;
revoke all on function private.has_active_organization_membership(uuid) from public;
revoke all on function private.has_owner_organization_membership(uuid) from public;
revoke all on function private.create_organization(text, text) from public;
revoke all on function public.create_organization(text, text) from public;

grant execute on function private.has_active_organization_membership(uuid) to authenticated;
grant execute on function private.has_owner_organization_membership(uuid) to authenticated;
grant execute on function public.create_organization(text, text) to authenticated;

comment on function private.create_organization(text, text) is
  'Security definer is required for one atomic bootstrap transaction while direct table inserts remain unavailable to authenticated clients. It derives the actor solely from auth.uid() and accepts no user ID.';
