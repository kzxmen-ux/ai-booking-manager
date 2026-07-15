# Organization Foundation Plan

## Purpose And Scope

This milestone establishes the first private tenant boundary after Supabase
authentication. It covers profiles, Organizations, active memberships, the
initial owner role, and the server-side organization-creation flow.

It does not add business settings, services, staff, working hours, public
conversations, Bookings, AI, CRM, billing, member invitations, organization
switching, or onboarding screens. Those are separate milestones.

## Design Principles

- Supabase Auth is the only identity source. Every operation derives the actor
  from the authenticated server session; browser-submitted user IDs are ignored.
- `Organization` is the tenant boundary. A private record is accessible only
  through an active `organization_members` row for `auth.uid()`.
- Authorization is enforced three times: server service checks, RLS, and
  organization-consistent foreign keys for later tenant records.
- User-editable `user_metadata`, a stored browser selection, and URL IDs are
  context hints only. They never grant access.
- Keep the first flow small: one authenticated user with no active membership
  can create one Organization and become its active owner in one database
  transaction.
- The schema supports multiple memberships later, but the MVP UI never offers
  a second Organization creation flow or an Organization switcher.

## Proposed Schema

### `profiles`

`profiles` represents a Supabase Auth user inside the application. It is not a
tenant-owned table and does not contain `organization_id`.

| Column | Rule |
| --- | --- |
| `user_id uuid` | Primary key and foreign key to `auth.users(id)` with `ON DELETE CASCADE`. |
| `display_name text nullable` | Optional, bounded presentation value; no role or tenant data. |
| `created_at`, `updated_at timestamptz` | Server-managed timestamps. |

The profile must not store an authorization role, a user-editable active
organization, or copied membership state. A profile is created lazily as part
of the first authenticated organization-creation transaction. This avoids an
Auth trigger and ensures a failed onboarding attempt does not leave a partial
application record.

### `organizations`

| Column | Rule |
| --- | --- |
| `id uuid` | Primary key, generated server-side. |
| `name text` | Required, trimmed, bounded business/organization name. |
| `created_by_user_id uuid` | Immutable foreign key to `auth.users(id)`; records the creator for bootstrap integrity, not an ongoing authorization shortcut. |
| `created_at`, `updated_at timestamptz` | Server-managed timestamps. |

`created_by_user_id` is proposed in addition to the existing data-model
description. It supports a tightly constrained bootstrap insert and must not
replace membership-based authorization after creation.

### `organization_members`

| Column | Rule |
| --- | --- |
| `id uuid` | Primary key. |
| `organization_id uuid` | Required foreign key to `organizations(id)`. |
| `user_id uuid` | Required foreign key to `auth.users(id)`. |
| `role` | Enum/check constrained to `owner`, `admin`, or `staff`. This milestone creates only `owner`. |
| `status` | Enum/check constrained to `active` or `inactive`. The first owner is `active`. |
| `created_at`, `updated_at timestamptz` | Server-managed timestamps. |

Required constraints are unique `(organization_id, user_id)` and unique
`(organization_id, id)`. The latter is retained for future composite foreign
keys from every tenant-owned table. A later membership-management milestone
must preserve at least one active owner per Organization.

## Atomic Organization Creation

1. The authenticated user reaches the protected post-authentication entry
   point with no active membership.
2. The server obtains the identity with the existing Supabase SSR client and
   validates it with `getClaims()` and `getUser()`.
3. A server-only organization service validates the organization name and
   invokes one database transaction/RPC using the caller's authenticated JWT.
4. The transaction creates or confirms the caller's profile, verifies again
   that the caller has no active membership, inserts the Organization, and
   inserts one active owner membership for that same authenticated user.
5. The transaction returns only the new organization ID and safe display data.
6. The server resolves the membership again before redirecting into the private
   dashboard context.

Implementation uses a narrowly scoped `SECURITY DEFINER` implementation in the
non-exposed `private` schema because a single transaction must create all three
rows while direct authenticated inserts remain unavailable. The only browser
RPC is a `SECURITY DEFINER` wrapper in `public`; both functions have fixed
`search_path` values, and only the public wrapper is executable by
`authenticated`. The private function accepts only name and optional display
name, derives the actor solely from `auth.uid()`, serializes retries with an
advisory transaction lock, checks for an existing active membership, and does
not accept a creator ID, owner ID, Organization ID, role, or status.

This is a reviewed exception for atomic bootstrap, not a general mechanism for
bypassing RLS. All normal private reads and updates remain RLS-aware.

## Current Organization Resolution

The server resolves organization context for every private operation:

- No active membership: redirect the authenticated user to organization
  onboarding once that protected route exists.
- Exactly one active membership: resolve that Organization server-side for the
  current dashboard session.
- More than one active membership: fail safely with a resolution-required
  state. The MVP has no selector and must not pick an arbitrary Organization.
  A future explicit organization route or switcher must still validate active
  membership on the server.
- An inactive membership or unknown organization: return safe `not_found` or
  `forbidden` behavior without revealing another tenant's existence.

Use organization-neutral MVP routes such as `/onboarding`, `/dashboard`, and
`/settings`. Do not add an organization ID or slug to application URLs yet.
Do not add `active_organization_id` to `profiles`; it would duplicate
membership state and invite stale or cross-tenant context bugs. The future
path to `/org/[slug]/...` remains possible without changing authorization.

## RLS Model

Every new table in the exposed `public` schema must enable RLS before data is
used. Policies target `authenticated`, but that clause is only an entry point,
not authorization.

### Profiles

- `SELECT`, `INSERT`, and `UPDATE` are limited to `user_id = auth.uid()`.
- The update policy uses both `USING` and `WITH CHECK` with the same predicate.
- No profile policy exposes another user's profile.

### Organizations

- `SELECT` requires an active membership for the row's `organization_id`.
- Bootstrap `INSERT` requires `created_by_user_id = auth.uid()`.
- Future `UPDATE` is owner-only and must require both an active owner
  membership in `USING` and the same Organization in `WITH CHECK`.
- There is no broad delete policy in this milestone.

### Organization Members

- Active owners can read all memberships in their Organization. Non-owner
  members can read only their own membership rows, which lets RLS safely
  evaluate current Organization context without exposing peer membership data.
- Bootstrap inserts the only membership in this milestone with fixed
  `user_id = auth.uid()`, `role = 'owner'`, and `status = 'active'`. The
  creation operation rejects a caller who already has any active membership.
- Do not expose direct browser policies for inserting, changing, or deleting
  membership rows. Owner-managed members are deferred until their service,
  invariants, and test coverage exist.

All later tenant-table policies use an `EXISTS` predicate against the caller's
own active membership for the target row's `organization_id`. Write policies
also constrain the role capability and use `WITH CHECK` to prevent changing
`organization_id` or attaching cross-tenant references. RLS policy design must
avoid self-referential policy recursion; this is verified with real SQL tests
before the migration is accepted.

## Server Authorization Boundary

The application service layer remains mandatory even when RLS exists:

1. Read the authenticated user from the request-scoped Supabase SSR client.
2. Resolve the target Organization and active membership server-side.
3. Map the requested operation to the role-capability matrix in
   `TENANT_MODEL.md`.
4. Validate all input and referenced IDs before querying or mutating data.
5. Use an RLS-aware client for normal private queries. A future server-only
   privileged operation still performs steps 1-4 and never accepts a browser
   user ID as authority.

`proxy.ts` may redirect for usability but is not the authorization boundary.
The existing protected page checks remain unchanged.

## Onboarding Plan

This milestone defines the backend contract only. It does not add an onboarding
screen yet.

- After signup or sign-in, only an authenticated user with no active
  membership is eligible for organization creation.
- A user with one active membership enters the existing organization context;
  the MVP does not present a second creation option.
- Multiple active memberships are treated as an integrity exception and must
  stop safely until explicit future organization resolution exists.
- The first UI step in the later onboarding implementation collects only the
  organization name and an optional profile display name.
- Successful creation establishes the owner membership and enters the
  organization-scoped dashboard.
- The fuller onboarding sequence from `DESIGN_SYSTEM.md` (locale, timezone,
  service, staff, hours, booking mode, and test booking) remains in subsequent
  business-setup milestones.
- Any future UI uses the existing Russian/Kazakh translation system and the
  accessible form patterns in `DESIGN_SYSTEM.md`.

## Migration And Rollback Strategy

1. Create a Supabase migration through the CLI; never hand-name migration
   timestamps.
2. Add `profiles`, `organizations`, and `organization_members`, constraints,
   indexes, RLS enablement, and minimal policies in one reviewed migration or
   a small ordered series where each step is deployable.
3. Apply first to a non-production Supabase project and run SQL/RLS tests with
   separate users and Organizations.
4. Inspect Supabase database advisors and migration status before deployment.
5. Use forward-only corrective migrations after any deployed migration. Do not
   run destructive down migrations against production tenant data.
6. Before destructive future schema work, take a verified backup and define a
   reversible operational procedure.

The organization-creation RPC must be created only with the schema and RLS
rules it needs. It must be tested as an ordinary authenticated caller, not with
a service-role browser client.

### Applied Development Migrations

The development project records the reviewed foundation schema as
`20260714151559_organization_foundation`. The local file is intentionally named
the same; its SQL content is unchanged from the reviewed foundation migration.
The original remote apply mechanism assigned this server-side version, so local
and remote history are aligned by filename rather than by editing remote history.

`20260714153123_revoke_anonymous_organization_rpc` is a forward-only
corrective migration. It revokes `EXECUTE` on
`public.create_organization(text, text)` from `PUBLIC`, `anon`,
`authenticated`, and `service_role`, then grants it only to `authenticated`.
It does not alter the function implementation or its `auth.uid()` validation.

## Verification Strategy

### Automated

- TypeScript, lint, and production build checks.
- Migration applies cleanly to a fresh test database.
- RLS tests with at least two users and two Organizations: each user can read
  only their profile and active membership; neither can read or mutate the
  other tenant's Organization or membership.
- Bootstrap tests: authenticated user creates exactly one Organization and one
  active owner membership; invalid name produces no partial Organization,
  profile, or membership state.
- Constraint tests: duplicate membership is rejected; invalid role/status is
  rejected; foreign keys reject unknown Auth users and Organizations.
- Authorization tests: an inactive member is denied; IDs and URL context from
  another tenant do not grant access; `UPDATE` cannot reassign tenant fields.
- RLS recursion and API-exposure tests: expected policies operate without
  recursion and no table becomes anonymously accessible.

### Manual

- New confirmed user signs in, creates an Organization, and reaches the
  protected dashboard context.
- Authenticated user with no Organization sees the planned onboarding entry
  once its UI is implemented.
- A second user cannot discover the first Organization by changing a URL or
  request identifier.
- Russian and Kazakh onboarding copy is checked only when the UI task begins.

## Implementation Order

1. Add typed domain constants and validation schemas for roles, status, and
   organization creation input.
2. Create the Supabase migration, constraints, indexes, RLS enablement, and
   narrowly scoped bootstrap transaction/RPC.
3. Add request-scoped server services for authenticated user, membership, and
   current Organization resolution.
4. Add route/server-action contracts for organization creation, with safe error
   codes and idempotent retry behavior.
5. Add the minimal protected onboarding UI and post-auth redirect behavior.
6. Add RLS, authorization, migration, and manual-flow verification before
   beginning business setup.

## Security Risks

- **Broken object-level authorization:** accepting a raw organization or user
  ID would allow cross-tenant access. Mitigation: derive identity from Supabase
  Auth and verify active membership at service, RLS, and foreign-key layers.
- **RLS gaps or recursion:** a permissive or recursive membership policy can
  either expose data or fail closed unexpectedly. Mitigation: minimal policies,
  isolated database tests, and no `TO authenticated`-only rules.
- **Partial organization creation:** separate inserts can leave an ownerless
  Organization. Mitigation: one authenticated database transaction.
- **Role escalation:** client-controlled roles, metadata, or status can create
  owner access. Mitigation: fixed bootstrap owner values and no direct member
  management in this milestone.
- **Service-role misuse:** it can bypass RLS. Mitigation: never expose it to
  the browser and do not use it for normal private data access.
- **Information leakage:** error responses can reveal tenants or memberships.
  Mitigation: stable localized error codes and safe `not_found`/`forbidden`
  behavior.

## Approved Decisions

- The MVP UI permits one Organization per user. The database continues to
  support multiple memberships for a future switcher, without a permanent
  single-organization database constraint.
- `profiles.display_name` is optional, editable in future onboarding, and never
  used for authorization. Empty values use a safe localized presentation
  fallback.
- `organizations.created_by_user_id` is immutable provenance, references
  `auth.users`, and does not replace active membership authorization.
- No `public_id` exists in this foundation. A public identifier will be added
  only with public Organization URLs, where it is needed and tested.
- MVP application URLs are organization-neutral. Current Organization context
  is derived server-side from exactly one active membership.
