# Security

## Tenant Isolation And Authorization

Every tenant-owned record includes `organization_id`. Private services require
an authenticated Supabase user, active membership, and a role capability before
querying or mutating data. RLS and composite foreign keys enforce the same
boundary in PostgreSQL.

RLS requirements:

- Enable RLS on every tenant-owned table exposed through Supabase.
- Derive access from active membership rows for `auth.uid()`, never from
  user-editable Auth metadata.
- Use tenant predicates for `SELECT`, role plus tenant predicates for writes,
  and both `USING` and `WITH CHECK` for `UPDATE`.
- Do not rely on `TO authenticated` alone, client filtering, or IDs supplied by
  the browser as authorization.
- Keep service-role credentials server-only. Server services still validate
  user role, Organization, and all cross-record relationships.

The complete MVP permission matrix is defined in `TENANT_MODEL.md`.

## Organization Bootstrap RPC

`public.create_organization(text, text)` is the sole browser-callable bootstrap
RPC. It is `SECURITY DEFINER` because one transaction must create the profile,
Organization, and owner membership while direct table inserts remain unavailable.
It has a fixed `search_path` and the implementation derives the actor only from
`auth.uid()`.

`PUBLIC`, `anon`, and `service_role` have no `EXECUTE` privilege on this RPC.
Only `authenticated` may execute it. The private bootstrap implementation is
not directly executable by API roles. Private membership helpers remain
executable by `authenticated` only because RLS policy evaluation requires them;
the `private` schema itself is not exposed through the Data API.

## Public Conversations

Public visitors do not access Supabase tables directly. When public chat URLs
are implemented, server routes will resolve a random public Organization
identifier, create a high-entropy conversation token, store only its hash, and
set the raw value in a secure HttpOnly SameSite cookie. Every public message,
Booking, cancellation, and reschedule request must match that token to the same
Conversation and Organization.

Public routes reject raw Organization IDs, arbitrary conversation IDs, and
client-supplied Booking states. Apply basic per-IP and per-conversation rate
limits and input-size limits. Losing the token requires owner handoff in MVP.

## Input And Data Protection

Validate Organization context, locale, normalized Kazakhstan phone, service and
staff IDs, date/time, booking mode, conversation token, client message UUID,
and webhook configuration. Escape or sanitize user-controlled text when it is
rendered.

For a booking, collect only name, phone, selected service, preferred or
confirmed date/time, optional comment, source channel, and status. Avoid logging
full conversation content, phone numbers, secrets, or provider payloads unless
required for a specific investigation.

## Secrets And Webhooks

Keep Supabase service-role, AI, and webhook secrets outside browser code. Tenant
API responses return no integration secret; they return only configuration state
or masked values. The exact server-only storage mechanism for a tenant webhook
secret is selected before that optional feature is enabled.

Generic CRM webhooks require HTTPS, a fixed payload version, tenant scoping,
signature/shared-secret verification, and an idempotency event ID. MVP sends
best effort only: failure does not change the Booking and there is no retry
scheduler or delivery guarantee.

## AI And Errors

Customer messages and AI responses are untrusted. AI output must validate
against the documented schema and cannot authorize or execute an action. Prompt
injection cannot override tenant, booking, or handoff rules.

Return safe, localized user errors or stable API error codes. Never expose
stack traces, SQL errors, provider raw responses, secrets, or whether a record
exists in another Organization.

## Deferred Decisions

- Conversation and customer data-retention period before production launch.
- Exact SQL syntax for RLS policies and exclusion constraint in the implementation
  migration.
