create table public.services (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  duration_minutes integer not null,
  price_minor bigint not null,
  currency text not null default 'KZT',
  is_active boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint services_organization_id_id_key unique (organization_id, id),
  constraint services_duration_minutes_valid check (duration_minutes between 5 and 720),
  constraint services_price_minor_non_negative check (price_minor >= 0),
  constraint services_currency_kzt check (currency = 'KZT')
);

create table public.service_translations (
  organization_id uuid not null,
  service_id uuid not null,
  locale text not null,
  name text not null,
  description text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (organization_id, service_id, locale),
  constraint service_translations_service_fkey
    foreign key (organization_id, service_id)
    references public.services (organization_id, id)
    on delete cascade,
  constraint service_translations_locale_valid check (locale in ('ru', 'kk')),
  constraint service_translations_name_is_trimmed check (
    name = btrim(name)
    and char_length(name) between 1 and 160
  ),
  constraint service_translations_description_is_trimmed check (
    description is null
    or (
      description = btrim(description)
      and char_length(description) between 1 and 2000
    )
  )
);

create table public.staff_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  display_name text not null,
  role_title text,
  phone_e164 text,
  organization_member_id uuid,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint staff_members_organization_id_id_key unique (organization_id, id),
  constraint staff_members_organization_member_key
    unique (organization_id, organization_member_id),
  constraint staff_members_membership_fkey
    foreign key (organization_id, organization_member_id)
    references public.organization_members (organization_id, id)
    on delete restrict,
  constraint staff_members_display_name_is_trimmed check (
    display_name = btrim(display_name)
    and char_length(display_name) between 1 and 120
  ),
  constraint staff_members_role_title_is_trimmed check (
    role_title is null
    or (
      role_title = btrim(role_title)
      and char_length(role_title) between 1 and 120
    )
  ),
  constraint staff_members_phone_e164_valid check (
    phone_e164 is null
    or phone_e164 ~ '^\+7[0-9]{10}$'
  )
);

create table public.staff_services (
  organization_id uuid not null,
  staff_member_id uuid not null,
  service_id uuid not null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (organization_id, staff_member_id, service_id),
  constraint staff_services_staff_member_fkey
    foreign key (organization_id, staff_member_id)
    references public.staff_members (organization_id, id)
    on delete restrict,
  constraint staff_services_service_fkey
    foreign key (organization_id, service_id)
    references public.services (organization_id, id)
    on delete restrict
);

create index services_organization_active_created_idx
  on public.services (organization_id, is_active, created_at desc, id);

create index staff_members_organization_active_created_idx
  on public.staff_members (organization_id, is_active, created_at desc, id);

create index staff_services_organization_service_idx
  on public.staff_services (organization_id, service_id, is_active, staff_member_id);

create or replace function private.prevent_tenant_ownership_reassignment()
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

  return new;
end;
$$;

create or replace function private.ensure_active_service_translations()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  target_organization_id uuid;
  target_service_id uuid;
begin
  if tg_op = 'DELETE' then
    target_organization_id := old.organization_id;
    target_service_id := old.service_id;
  elsif tg_table_name = 'services' then
    target_organization_id := new.organization_id;
    target_service_id := new.id;
  else
    target_organization_id := new.organization_id;
    target_service_id := new.service_id;
  end if;

  if exists (
    select 1
    from public.services as service
    where service.organization_id = target_organization_id
      and service.id = target_service_id
      and service.is_active
  ) and not (
    select count(*) = 2
      and count(*) filter (where locale = 'ru') = 1
      and count(*) filter (where locale = 'kk') = 1
    from public.service_translations as translation
    where translation.organization_id = target_organization_id
      and translation.service_id = target_service_id
  ) then
    raise exception using
      errcode = '23514',
      message = 'ACTIVE_SERVICE_REQUIRES_RU_AND_KK_TRANSLATIONS';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;

  return new;
end;
$$;

create trigger services_set_updated_at
before update on public.services
for each row execute function private.set_updated_at();

create trigger service_translations_set_updated_at
before update on public.service_translations
for each row execute function private.set_updated_at();

create trigger staff_members_set_updated_at
before update on public.staff_members
for each row execute function private.set_updated_at();

create trigger staff_services_set_updated_at
before update on public.staff_services
for each row execute function private.set_updated_at();

create trigger services_prevent_tenant_reassignment
before update on public.services
for each row execute function private.prevent_tenant_ownership_reassignment();

create trigger service_translations_prevent_tenant_reassignment
before update on public.service_translations
for each row execute function private.prevent_tenant_ownership_reassignment();

create trigger staff_members_prevent_tenant_reassignment
before update on public.staff_members
for each row execute function private.prevent_tenant_ownership_reassignment();

create trigger staff_services_prevent_tenant_reassignment
before update on public.staff_services
for each row execute function private.prevent_tenant_ownership_reassignment();

create constraint trigger services_require_localized_names
after insert or update of is_active on public.services
deferrable initially deferred
for each row execute function private.ensure_active_service_translations();

create constraint trigger service_translations_preserve_active_names
after insert or update or delete on public.service_translations
deferrable initially deferred
for each row execute function private.ensure_active_service_translations();

alter table public.services enable row level security;
alter table public.service_translations enable row level security;
alter table public.staff_members enable row level security;
alter table public.staff_services enable row level security;

create policy "services_select_active_member"
on public.services
for select
to authenticated
using (
  (select auth.uid()) is not null
  and private.has_active_organization_membership(organization_id)
);

create policy "services_insert_owner"
on public.services
for insert
to authenticated
with check (
  (select auth.uid()) is not null
  and private.has_owner_organization_membership(organization_id)
);

create policy "services_update_owner"
on public.services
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

create policy "service_translations_select_active_member"
on public.service_translations
for select
to authenticated
using (
  (select auth.uid()) is not null
  and private.has_active_organization_membership(organization_id)
);

create policy "service_translations_insert_owner"
on public.service_translations
for insert
to authenticated
with check (
  (select auth.uid()) is not null
  and private.has_owner_organization_membership(organization_id)
);

create policy "service_translations_update_owner"
on public.service_translations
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

create policy "staff_members_select_active_member"
on public.staff_members
for select
to authenticated
using (
  (select auth.uid()) is not null
  and private.has_active_organization_membership(organization_id)
);

create policy "staff_members_insert_owner"
on public.staff_members
for insert
to authenticated
with check (
  (select auth.uid()) is not null
  and private.has_owner_organization_membership(organization_id)
);

create policy "staff_members_update_owner"
on public.staff_members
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

create policy "staff_services_select_active_member"
on public.staff_services
for select
to authenticated
using (
  (select auth.uid()) is not null
  and private.has_active_organization_membership(organization_id)
);

create policy "staff_services_insert_owner"
on public.staff_services
for insert
to authenticated
with check (
  (select auth.uid()) is not null
  and private.has_owner_organization_membership(organization_id)
);

create policy "staff_services_update_owner"
on public.staff_services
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

revoke all on table public.services
  from public, anon, authenticated, service_role;
revoke all on table public.service_translations
  from public, anon, authenticated, service_role;
revoke all on table public.staff_members
  from public, anon, authenticated, service_role;
revoke all on table public.staff_services
  from public, anon, authenticated, service_role;

grant select on table public.services to authenticated;
grant insert (organization_id, duration_minutes, price_minor, currency, is_active)
  on table public.services to authenticated;
grant update (duration_minutes, price_minor, is_active)
  on table public.services to authenticated;

grant select on table public.service_translations to authenticated;
grant insert (organization_id, service_id, locale, name, description)
  on table public.service_translations to authenticated;
grant update (name, description)
  on table public.service_translations to authenticated;

grant select on table public.staff_members to authenticated;
grant insert (
  organization_id,
  display_name,
  role_title,
  phone_e164,
  organization_member_id,
  is_active
)
  on table public.staff_members to authenticated;
grant update (
  display_name,
  role_title,
  phone_e164,
  organization_member_id,
  is_active
)
  on table public.staff_members to authenticated;

grant select on table public.staff_services to authenticated;
grant insert (organization_id, staff_member_id, service_id, is_active)
  on table public.staff_services to authenticated;
grant update (is_active)
  on table public.staff_services to authenticated;

create or replace function public.create_service(
  p_organization_id uuid,
  p_duration_minutes integer,
  p_price_minor bigint,
  p_is_active boolean,
  p_name_ru text,
  p_description_ru text,
  p_name_kk text,
  p_description_kk text
)
returns uuid
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  new_service_id uuid;
begin
  insert into public.services (
    organization_id,
    duration_minutes,
    price_minor,
    currency,
    is_active
  )
  values (
    p_organization_id,
    p_duration_minutes,
    p_price_minor,
    'KZT',
    p_is_active
  )
  returning id into new_service_id;

  insert into public.service_translations (
    organization_id,
    service_id,
    locale,
    name,
    description
  )
  values
    (p_organization_id, new_service_id, 'ru', p_name_ru, p_description_ru),
    (p_organization_id, new_service_id, 'kk', p_name_kk, p_description_kk);

  return new_service_id;
end;
$$;

create or replace function public.update_service(
  p_organization_id uuid,
  p_service_id uuid,
  p_duration_minutes integer,
  p_price_minor bigint,
  p_is_active boolean,
  p_name_ru text,
  p_description_ru text,
  p_name_kk text,
  p_description_kk text
)
returns boolean
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  updated_count integer;
begin
  update public.services
  set
    duration_minutes = p_duration_minutes,
    price_minor = p_price_minor,
    is_active = p_is_active
  where organization_id = p_organization_id
    and id = p_service_id;

  get diagnostics updated_count = row_count;

  if updated_count <> 1 then
    raise exception using errcode = 'P0002', message = 'SERVICE_NOT_FOUND';
  end if;

  insert into public.service_translations (
    organization_id,
    service_id,
    locale,
    name,
    description
  )
  values
    (p_organization_id, p_service_id, 'ru', p_name_ru, p_description_ru),
    (p_organization_id, p_service_id, 'kk', p_name_kk, p_description_kk)
  on conflict (organization_id, service_id, locale)
  do update set
    name = excluded.name,
    description = excluded.description;

  return true;
end;
$$;

revoke all on function private.prevent_tenant_ownership_reassignment() from public;
revoke all on function private.ensure_active_service_translations() from public;

revoke all on function public.create_service(
  uuid,
  integer,
  bigint,
  boolean,
  text,
  text,
  text,
  text
) from public, anon, authenticated, service_role;

revoke all on function public.update_service(
  uuid,
  uuid,
  integer,
  bigint,
  boolean,
  text,
  text,
  text,
  text
) from public, anon, authenticated, service_role;

grant execute on function public.create_service(
  uuid,
  integer,
  bigint,
  boolean,
  text,
  text,
  text,
  text
) to authenticated;

grant execute on function public.update_service(
  uuid,
  uuid,
  integer,
  bigint,
  boolean,
  text,
  text,
  text,
  text
) to authenticated;
