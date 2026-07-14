# Tenant Model

## Principle

Organization is the tenant boundary. A user can access a tenant-owned record
only through an active Organization membership and a permitted role. Every
tenant-owned table includes `organization_id`; database relationships must also
enforce that related records belong to that same Organization.

## Membership Roles

| Capability | Owner | Admin | Staff |
| --- | --- | --- | --- |
| Read all Organization operational data | Yes | Yes | Assigned bookings only |
| Manage settings, services, staff, working hours | Yes | Yes | No |
| Manage members and roles | Yes | No | No |
| View and manage conversations, handoff, manual replies | Yes | Yes | No |
| Confirm, reject, cancel, or reschedule bookings | Yes | Yes | No |
| Mark assigned booking completed or no-show | Yes | Yes | Yes |
| Manage CRM integration settings | Yes | No | No |
| Change future manual subscription state | Yes | No | No |

`staff` access is deliberately narrow for MVP. A staff member has no access to
customer conversations unless a later product requirement explicitly expands
the role. At least one active owner must remain in every Organization.

## Application Authorization

- Private routes obtain the user from Supabase Auth and resolve the target
  Organization from a route parameter or active organization context.
- Every service verifies active membership and the capability above before its
  query or mutation. IDs alone never establish authorization.
- Tenant-owned mutations validate that every referenced ID belongs to the same
  Organization before invoking database operations.
- A membership becoming inactive immediately denies private access.
- Authorization failures return a safe `not_found` or `forbidden` response and
  never disclose another Organization's data.

## Supabase RLS Expectations

- Enable RLS on every tenant-owned table in an exposed schema. Do not grant
  browser clients access to secret storage.
- RLS must derive authorization from an active `organization_members` row for
  `auth.uid()`; do not use user-editable Auth metadata as an authorization
  claim.
- Private `SELECT` policies permit rows only when an active membership exists
  for that row's `organization_id`.
- Private writes require both a role predicate and tenant predicate. `UPDATE`
  policies must use both `USING` and `WITH CHECK` so a user cannot move a row to
  another Organization.
- The membership table allows an active owner to read all memberships in their
  Organization. A non-owner may read only their own membership rows; no direct
  browser membership changes exist in this milestone. The SQL design must avoid
  policy recursion when checking membership.
- RLS is defense in depth for server-side service-role operations. A service
  role key is server-only and never replaces application authorization.

## Resource-Specific Write Rules

- Owner: full write access to Organization settings, memberships, integrations,
  and all operational records.
- Admin: write access to services, staff, working hours, customers,
  conversations, messages, and bookings in the Organization; no membership,
  integration, or subscription changes.
- Staff: may set only their assigned Booking from `confirmed` to `completed` or
  `no_show`. Staff cannot confirm, reject, cancel, reschedule, or change service,
  staff assignment, organization, customer, or conversation references.
- Booking confirmation and automatic creation must be performed by a trusted
  server service so the database constraint is the concurrency authority.

## Secure Public Conversation Access

Public visitors are not Organization members. They never query tenant tables
through the Supabase browser client.

1. A future server route resolves an enabled Organization by a random public
   identifier added with public chat URLs.
2. The server creates or reuses a Customer and creates a Conversation.
3. It generates a high-entropy conversation token, stores only its hash, and
   sets the raw token in a secure, HttpOnly, SameSite cookie scoped to the
   public conversation route.
4. Later public message, booking, cancellation, and reschedule routes require
   the token. The server hashes it, matches it to the Conversation and
   Organization, then validates the requested action.
5. Public endpoints return only the current conversation and booking data that
   belongs to the validated token. They never accept an arbitrary
   `organization_id` or expose private settings, other conversations, or admin
   fields.

The server applies basic per-IP and per-conversation request limits to public
chat and booking actions. The token is a proof of possession, not a durable
customer account; losing the browser session requires owner handoff in MVP.
