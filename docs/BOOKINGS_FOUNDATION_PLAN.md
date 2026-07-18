# Bookings Foundation Plan

## Status And Scope

This document plans the Bookings foundation. It does not approve or implement
migrations, Customer or Booking tables, database functions, RLS, server
utilities, UI, public booking, conversations, AI, CRM, or billing.

The milestone direction is automatic booking confirmation. The proposed MVP
lifecycle is `confirmed`, `cancelled`, `completed`, and `no_show`. This plan
does not reintroduce `pending` or `rejected`.

Several older project documents still describe request mode, `pending` and
`rejected`, and broader `admin` or `staff` Booking mutations. Those statements
conflict with the current milestone direction. Until the open decisions below
are approved, this plan is the proposed Booking-specific override; the older
documents should be reconciled in the implementation milestone rather than
silently implemented.

## Goals

- Persist Customers and confirmed Bookings within the Organization tenant.
- Make one database transaction the authority for automatic confirmation.
- Prevent overlapping time for one Staff Member under concurrency.
- Preserve enough immutable Booking data for historical correctness when
  Customer or Service records later change.
- Connect confirmed Bookings to the existing availability conflict boundary.
- Define private dashboard authorization and a safe future public boundary.
- Support cancellation, rescheduling, completion, and no-show transitions.

## Non-Goals

- Request-mode approval, `pending`, or `rejected` status.
- Booking, customer, calendar, or public booking UI.
- Conversations, public token issuance, AI actions, CRM, billing, payments, or
  notifications.
- Full CRM profiles, customer segmentation, notes, tags, marketing consent,
  loyalty, imports, or customer merge tooling.
- Recurring appointments, group appointments, rooms, capacity, waitlists,
  deposits, service buffers, multi-location, or complex audit history.
- Anonymous table access or direct anonymous Booking inserts.

## Booking Lifecycle

### Proposed states

- `confirmed`: active appointment; blocks Staff time.
- `cancelled`: terminal cancellation; does not block Staff time.
- `completed`: terminal operational outcome.
- `no_show`: terminal operational outcome.

Proposed transitions:

```text
create -> confirmed
confirmed -> cancelled
confirmed -> completed
confirmed -> no_show
confirmed -> confirmed (atomic reschedule of start/end only)
```

Terminal rows are not reactivated. A replacement for a cancelled Booking is a
new confirmed Booking with a new idempotency key. State functions should be
idempotent when the requested terminal state is already stored and reject all
other invalid transitions with stable errors.

The recommended overlap predicate includes `confirmed`, `completed`, and
`no_show`. This keeps a Booking blocking until its scheduled end even if an
owner marks it completed or no-show early. Historical completed/no-show rows do
not interfere with future slots because their stored ranges are in the past.
This recommendation requires explicit approval.

## Proposed Customer Schema

### `customers`

| Column | Proposed type | Rule |
| --- | --- | --- |
| `id` | `uuid` | Database-generated primary key |
| `organization_id` | `uuid` | Required tenant key, immutable |
| `display_name` | `text` | Required, trimmed, bounded |
| `phone_e164` | `text` | Required normalized Kazakhstan `+7` phone |
| `email` | deferred | Not proposed unless explicitly approved |
| `created_at` | `timestamptz` | Database-generated |
| `updated_at` | `timestamptz` | Trigger-maintained |

Constraints and behavior:

- primary key `(id)` and supporting unique `(organization_id, id)`;
- FK `organization_id` to `organizations(id)` with restrictive deletion;
- unique `(organization_id, phone_e164)` as the deduplication authority;
- `phone_e164` matches the existing Kazakhstan `^\\+7[0-9]{10}$` convention;
- `display_name` is trimmed, non-empty, and bounded, recommended 120 chars;
- `organization_id` cannot be reassigned;
- a conflict-safe insert/upsert resolves concurrent creation of the same phone
  to one Customer row;
- a later booking may refresh the normalized Customer display name, while
  Booking snapshots preserve historical values;
- phone is identity/deduplication data, never authentication or authorization.

This is intentionally not a CRM model. The Customer provides a stable tenant-
owned identity for future conversation linkage and Booking history only.

## Proposed Booking Schema

### `bookings`

| Column | Proposed type | Rule |
| --- | --- | --- |
| `id` | `uuid` | Database-generated primary key |
| `organization_id` | `uuid` | Required tenant key, immutable |
| `customer_id` | `uuid` | Required same-tenant Customer reference |
| `service_id` | `uuid` | Required same-tenant Service reference |
| `staff_member_id` | `uuid` | Required same-tenant Staff reference |
| `start_at` | `timestamptz` | Inclusive UTC appointment start |
| `end_at` | `timestamptz` | Exclusive UTC appointment end |
| `timezone_snapshot` | `text` | Required IANA context, initially `Asia/Almaty` |
| `status` | enum | Proposed lifecycle state |
| `duration_minutes_snapshot` | `integer` | Service duration used to derive `end_at` |
| `price_minor_snapshot` | `bigint` | KZT price at confirmation time |
| `currency_snapshot` | `text` | Fixed `KZT` in MVP |
| `service_name_ru_snapshot` | `text` | Proposed immutable Russian name |
| `service_name_kk_snapshot` | `text` | Proposed immutable Kazakh name |
| `customer_name_snapshot` | `text` | Proposed immutable booked name |
| `customer_phone_snapshot` | `text` | Proposed immutable normalized booked phone |
| `customer_comment` | `text` | Optional trimmed, bounded customer input |
| `source` | enum | Trusted entry surface, values awaiting approval |
| `idempotency_key` | `uuid` | Required per booking action |
| `created_by_user_id` | `uuid` | Nullable audit-only Auth user reference |
| `cancelled_at` | `timestamptz` | Nullable, required only for cancelled state |
| `cancellation_reason` | `text` | Optional bounded reason, awaiting approval |
| `created_at` | `timestamptz` | Database-generated |
| `updated_at` | `timestamptz` | Trigger-maintained |

No `conversation_id` FK is proposed before Conversations exist. A later
conversation migration may add a nullable tenant-consistent relationship.
`source` and `idempotency_key` preserve a clean future integration boundary
without inventing a Conversation record now.

### Normalized references versus snapshots

Normalized references support current operations:

- `customer_id` groups Booking history for one Customer;
- `service_id` and `staff_member_id` support current operational views;
- the Staff-Service relationship is validated for every creation and
  reschedule.

Snapshots protect historical meaning:

- duration and price must not change when the Service is edited later;
- service names preserve RU/KK display for the original purchase context;
- booked Customer name and phone remain stable if the Customer record changes;
- timezone preserves the wall-clock interpretation shown at confirmation.

The recommended implementation stores all listed snapshots. Their exact
approval is an open decision below.

### Constraints and tenant consistency

- primary key `(id)` and unique `(organization_id, id)`;
- composite FK `(organization_id, customer_id)` to
  `customers(organization_id, id)`;
- composite FK `(organization_id, staff_member_id, service_id)` to the existing
  `staff_services(organization_id, staff_member_id, service_id)` key;
- separate same-tenant Service or Staff FKs only if required for delete
  behavior or planner performance; avoid redundant constraints by default;
- `start_at < end_at`;
- `end_at = start_at + duration_minutes_snapshot * interval '1 minute'`;
- duration snapshot from 5 through 720 minutes;
- non-negative price and fixed `KZT` currency;
- valid IANA timezone value supplied by the server provider;
- trimmed, non-empty required snapshots and bounded optional comment/reason;
- unique `(organization_id, idempotency_key)`;
- cancellation metadata consistency: `cancelled_at` exists only for
  `cancelled`, and a cancelled row requires it;
- Organization, Customer, Service, Staff, idempotency, source, financial, and
  identity snapshot fields are immutable after creation;
- rescheduling may update only start/end and a reschedule timestamp if approved;
- status transitions are constrained by narrow functions and a defensive
  transition trigger or equivalent database validation.

## Overlap And Concurrency Strategy

Enable `btree_gist` if it is not already available, then use a partial GiST
exclusion constraint equivalent to:

```sql
exclude using gist (
  organization_id with =,
  staff_member_id with =,
  tstzrange(start_at, end_at, '[)') with &&
)
where (status in ('confirmed', 'completed', 'no_show'))
```

Half-open ranges allow one Booking to start exactly when another ends. The
Organization key is included for explicit tenant consistency even though Staff
IDs are UUIDs. `cancelled` rows do not block.

Two concurrent transactions may both observe a displayed slot. Both may run
the same validation, but the exclusion constraint permits at most one
conflicting write. Map SQLSTATE `23P01` to a stable `slot-unavailable` result;
never retry it as a confirmed success.

Availability is advisory. A slot is not held, reserved, or confirmed until the
constrained transaction commits.

## Atomic Automatic Booking Operation

### Trusted database boundary

Plan one private transactional core plus narrow caller-specific wrappers:

- a private core performs customer resolution and confirmed Booking insertion;
- an authenticated wrapper derives the actor from `auth.uid()`, derives the
  Organization from the same-tenant active Staff-Service assignment, verifies
  active owner membership, and calls the core;
- a future public wrapper is added only with the conversation/public-capability
  milestone and derives context from a validated server-side capability;
- neither wrapper accepts an Organization ID, end time, status, role, price,
  duration, service snapshots, or Customer ID from the browser.

The authenticated wrapper should accept only validated booking intent:

- Service ID;
- Staff Member ID;
- requested start instant;
- Customer name and phone;
- optional comment;
- idempotency key.

`source` is fixed by the trusted wrapper rather than selected by the browser.
The operation should use `SECURITY DEFINER` only if direct Booking/Customer
mutation grants remain revoked, with a fixed minimal `search_path`, explicit
authorization, owner set to a controlled database role, and `PUBLIC`, `anon`,
and unnecessary role execution revoked. This privileged design requires a
focused implementation security review.

### Transaction steps

1. Require the authenticated owner wrapper or a future validated public
   capability wrapper.
2. Resolve Organization from the active same-tenant Staff-Service assignment.
3. Verify the active Service, active Staff Member, and active assignment.
4. Lock the relevant Service, Staff, and assignment rows against concurrent
   deactivation during the transaction.
5. Read duration, price, currency, RU/KK names, and server timezone.
6. Derive `end_at`; reject caller-supplied end/status/snapshots.
7. Validate the 15-minute local start grid, 60-minute lead time, and 60-day
   Organization-local booking window with a controllable database clock in
   tests.
8. Re-evaluate recurring working hours and exception precedence for the exact
   interval. The complete duration must fit one effective interval.
9. Query blocking Booking ranges for a useful early `slot-unavailable` result.
10. Normalize the Kazakhstan phone and create-or-resolve Customer under unique
    `(organization_id, phone_e164)` semantics.
11. Validate idempotency. Return an existing matching result for a true retry;
    reject reuse of the same key with different intent.
12. Insert one `confirmed` Booking with database-derived snapshots.
13. Let the exclusion constraint decide the final concurrent winner.
14. Return only committed confirmed Booking details.

The schedule eligibility implementation should be factored into a private
database helper used by create and reschedule operations, with parity tests
against the existing TypeScript availability engine. Avoid two undocumented
definitions of exception precedence, lead time, window, or timezone behavior.

If schedule edits must be serialized with booking creation, add a Staff-scoped
transaction advisory lock shared by booking and schedule mutation paths. This
is a correctness hardening item to validate during implementation; the Booking
exclusion constraint remains mandatory regardless.

## Customer Deduplication And Idempotency

The recommended Customer identity key is normalized phone within an
Organization: `(organization_id, phone_e164)`. The transaction performs an
insert-on-conflict lookup so concurrent identical phones cannot create multiple
Customers.

Customer deduplication is separate from Booking idempotency. A repeat Customer
may have many Bookings. `idempotency_key` identifies one create action, and the
database unique constraint prevents duplicate Bookings caused by retries.

Raw phone input is normalized server-side before database access. Invalid or
unsupported numbers fail with a safe validation result. Phone values should not
appear in routine logs or database errors returned to callers.

## Booking Changes

### Cancellation

- owner-only in the proposed private MVP;
- lock and scope the Booking to the current Organization;
- permit `confirmed -> cancelled` only;
- set `cancelled_at` from the database clock and optional bounded reason;
- be idempotent when already cancelled without changing historical fields;
- cancellation immediately removes the row from the exclusion predicate.

### Rescheduling

- lock the existing confirmed Booking row;
- retain Customer, Service, Staff, source, financial, and identity snapshots;
- validate the new start using the stored duration snapshot;
- re-run active resource, assignment, schedule, exception, lead, and window
  checks;
- update start/end atomically, with the exclusion constraint as final guard;
- exclude the current Booking ID from the preliminary conflict query;
- reject rescheduling terminal rows;
- recommended strategy is an in-place update because full audit history is out
  of scope. Rescheduling a cancelled Booking creates a new Booking instead.

### Completion and no-show

- proposed owner-only mutations;
- only `confirmed -> completed` or `confirmed -> no_show`;
- idempotent for the same terminal state;
- recommended to keep the range blocking until its scheduled end through the
  exclusion predicate;
- reject attempts before an approved operational time threshold if the product
  later requires one. No threshold is assumed in this plan.

## Availability Integration

Replace `emptyBookingConflictProvider` with a server-only bookings-backed
provider after the schema exists. It will:

- receive a trusted Organization ID from the current availability context;
- validate bounded start/end input and Staff IDs;
- query only blocking statuses in that Organization;
- use `start_at < queryEnd` and `end_at > queryStart` half-open overlap logic;
- return normalized UTC ranges grouped by Staff Member;
- select no Customer or snapshot data;
- fail closed on database errors rather than returning false availability.

The provider affects displayed availability. Atomic creation and rescheduling
must still perform their own in-transaction eligibility check and constrained
write. The provider never becomes a reservation mechanism.

## Authorization, RLS, And Grants

### Private dashboard baseline

- active Organization members may SELECT Bookings in their Organization;
- active Organization members may read the minimal Customer fields required by
  Booking views, subject to final privacy approval;
- only an active owner may create, cancel, reschedule, complete, or mark no-show
  in this milestone;
- `admin` and `staff` receive no Booking mutation permission unless explicitly
  approved later;
- inactive members, non-members, and anon receive no table access;
- browser Organization IDs are never accepted as authorization.

### RLS policies

Enable RLS on both exposed tables before grants.

- SELECT uses active membership for the row's `organization_id`;
- no direct anonymous policy;
- if direct authenticated Customer mutation is not required, do not create
  direct Customer INSERT/UPDATE/DELETE policies;
- Booking mutations should be available only through narrow transaction
  functions, not direct table INSERT/UPDATE/DELETE grants;
- if any UPDATE policy is introduced, it must have owner-and-tenant predicates
  in both `USING` and `WITH CHECK`;
- do not use `auth.role()`, JWT user metadata, browser filters, Customer phone,
  or source values for authorization.

### Least privilege

- revoke all default table and function access from `PUBLIC`, `anon`,
  `authenticated`, and `service_role` before explicit grants;
- grant authenticated SELECT only where approved;
- revoke direct Booking and Customer mutation grants from browser roles;
- grant execute only on approved authenticated wrappers;
- keep private helpers outside exposed schemas and revoke execution from API
  roles;
- future public booking uses a server-mediated capability and receives no anon
  table grants or generic internal RPC execute privilege.

## Future Public Booking Boundary

Public booking is not implemented in this milestone. Its future adapter must:

1. Validate a high-entropy conversation/public booking capability on the
   server, using a stored hash and secure HttpOnly cookie where applicable.
2. Derive Organization and allowed Conversation context from that capability.
3. Apply input size, per-IP, and per-capability rate limits.
4. Normalize Customer input and validate Service, Staff, start, and
   idempotency.
5. Invoke the same private atomic booking core with a fixed trusted `website`
   source.
6. Return only safe confirmation details linked to that capability.

Anon must not receive SELECT/INSERT/UPDATE/DELETE on Customers or Bookings and
must not execute an internal owner RPC. A future public wrapper must not accept
arbitrary Organization, Customer, Conversation, status, role, price, duration,
or snapshot values.

## Server Utility Plan

All utilities are typed, server-only, resolve the current Organization, scope
resource IDs to it, and return stable errors without raw database details.

- `listBookings(filters, cursor)`: bounded tenant list ordered by start/id.
- `getBooking(bookingId)`: one tenant-scoped Booking with safe Customer data.
- `createBooking(input)`: owner capability plus atomic confirmed Booking RPC.
- `cancelBooking(bookingId, reason?)`: owner-only lifecycle function.
- `rescheduleBooking(bookingId, startAt, idempotencyKey)`: owner-only atomic
  availability revalidation and constrained update.
- `completeBooking(bookingId)`: owner-only transition.
- `markBookingNoShow(bookingId)`: owner-only transition.
- `listCustomerBookingHistory(customerId, cursor)`: tenant-scoped history.
- `bookingsConflictProvider`: confirmed/blocking range source for availability.

Central validation covers UUIDs, cursors, status/date filters, timestamps,
15-minute local grid, lead/window bounds, Kazakhstan phone normalization,
Customer and snapshot lengths, comment/reason lengths, idempotency UUIDs, and
safe mapping of unique, check, FK, RLS, and exclusion failures.

## Query And Index Plan

- `bookings (organization_id, start_at, id)` for chronological lists;
- `bookings (organization_id, status, start_at, id)` for operational filters;
- `bookings (organization_id, customer_id, start_at desc, id)` for Customer
  history;
- exclusion-constraint GiST index for Staff overlap queries;
- unique index `(organization_id, idempotency_key)`;
- unique Customer index `(organization_id, phone_e164)`;
- optional Customer name search index is deferred until a real query requires
  it;
- avoid indexes duplicated by primary, unique, composite FK support, or GiST
  constraints;
- verify plans and Supabase performance advisors against representative
  availability and list queries.

## Verification Strategy

### Database and RLS tests

1. Owner creates a valid confirmed Booking.
2. Inactive Service is rejected.
3. Inactive Staff Member is rejected.
4. Inactive or absent Staff-Service assignment is rejected.
5. A slot outside weekly working hours is rejected.
6. A blocking schedule exception is rejected.
7. Special working hours and weekly precedence match the scheduling engine.
8. A start before the 60-minute lead boundary is rejected.
9. A start beyond the 60-day window is rejected.
10. Invalid local grid or timezone conversion fails closed.
11. Cross-tenant Service and Staff IDs fail safely.
12. Same-tenant composite FKs reject invalid Customer/assignment links.
13. A valid adjacent Booking is accepted.
14. An overlapping blocking Booking is rejected by `23P01`.
15. Two concurrent same-slot transactions produce exactly one success.
16. Same normalized phone in one Organization resolves one Customer.
17. The same phone in two Organizations creates two isolated Customers.
18. Idempotent retry returns the same Booking; changed intent with the same key
    is rejected.
19. Cancellation stops future conflict blocking and stores approved metadata.
20. Rescheduling revalidates availability and preserves overlap protection.
21. Failed rescheduling leaves the original Booking unchanged.
22. Completed/no-show transitions follow the approved state machine.
23. Completed/no-show overlap behavior matches the approved predicate.
24. Active members can read their tenant Bookings.
25. Owner can mutate; non-owner active members cannot mutate.
26. Inactive members and non-members cannot read or mutate.
27. Anon cannot access Customers, Bookings, or internal RPCs.
28. Organization and immutable snapshot fields cannot be reassigned.
29. Customer history is tenant-scoped and cursor-stable.
30. Grants, function ACLs, fixed search paths, RLS, and advisors show no broad
    access.

Use disposable Organizations and users in a rollback transaction. Concurrency
tests require two independent database sessions rather than one transaction.
Use an injectable or database-controlled clock for deterministic lead/window
tests.

### Application tests

- Booking conflict provider returns only same-tenant blocking ranges;
- conflict provider applies exact half-open boundaries;
- availability removes confirmed/blocking Booking intervals;
- conflict provider database failure returns a controlled unavailable result;
- utilities never accept or trust Organization ID;
- UUID, phone, timestamp, comment, reason, and idempotency validation;
- raw PostgreSQL errors and cross-tenant existence are not exposed;
- pagination and stable ordering for Booking and Customer history.

### Tooling

- create migrations only after reading Supabase CLI `--help`;
- apply only to an explicitly approved development project;
- run pgTAP, two-session concurrency tests, migration history checks, database
  lint, and security/performance advisors;
- inspect tables, enums, constraints, composite FKs, indexes, triggers,
  functions, grants, and RLS through catalog queries;
- run scheduling parity tests, lint, typecheck, build, and `git diff --check`;
- do not apply to production without separate approval.

## Rollout And Rollback Considerations

- Use additive migrations and correct applied migrations forward.
- Create enums/tables/constraints/RLS/grants/functions transactionally where
  PostgreSQL permits.
- Existing Organizations, Services, Staff, schedules, and exceptions remain
  untouched; new tables begin empty.
- Deploy schema before server utilities that query Bookings; retain the empty
  conflict provider until the schema and provider are both verified.
- A server rollback may leave unused RLS-protected tables safely in place.
- Do not remove the exclusion constraint, disable RLS, broaden grants, truncate
  tenant data, or reset the project as rollback shortcuts.
- Lifecycle, blocking-status, deduplication, or snapshot changes after real
  Bookings exist require explicit data-impact and migration review.

## Security And Correctness Risks

- **Stale displayed availability:** mitigated by in-transaction revalidation
  and exclusion-constrained insert.
- **Concurrent same-slot creation:** mitigated by the partial GiST exclusion
  constraint and explicit `23P01` handling.
- **Cross-tenant IDs:** mitigated by Organization derivation, active owner
  checks, tenant filters, RLS, and composite FKs.
- **Privileged function bypass:** mitigated by minimal inputs, fixed search
  paths, revoked direct writes/PUBLIC execution, and explicit actor derivation.
- **Duplicate Customers:** mitigated by server phone normalization and tenant-
  scoped unique constraint.
- **Idempotency misuse:** mitigated by tenant-scoped unique keys and payload
  equivalence checks before returning an existing Booking.
- **Historical drift:** mitigated by immutable Service, price, Customer, and
  timezone snapshots.
- **Early terminal transition frees time:** mitigated by the recommended
  completed/no-show blocking predicate, pending approval.
- **Schedule mutation race:** evaluate a shared Staff advisory transaction lock
  for schedule changes and booking operations.
- **Sensitive Customer exposure:** minimize selected fields, avoid phone logs,
  and keep anon/direct public access revoked.
- **Availability logic drift:** use one documented precedence model, private SQL
  helpers, parity tests, and a real bookings conflict provider.
- **Legacy documentation conflict:** reconcile request mode and role rules after
  product approval before implementation.

## Proposed Implementation Order

1. Approve the open product decisions and reconcile lifecycle/permission docs.
2. Finalize enums, snapshot columns, cancellation metadata, and blocking
   predicate.
3. Design the private eligibility/core function and authenticated wrapper with
   a focused SECURITY DEFINER review.
4. Create additive Customer/Booking migrations with tenant-safe constraints,
   indexes, RLS, grants, transition protection, and overlap exclusion.
5. Add pgTAP and two-session concurrency tests before remote application.
6. Apply only to the approved development project and inspect remote catalogs,
   history, lints, and advisors.
7. Add centralized validation, typed server utilities, and lifecycle mutations.
8. Implement and inject the bookings-backed availability conflict provider.
9. Run database, concurrency, parity, isolation, static, and build checks.
10. Plan private Booking UI and future public capability in separate approved
    milestones.

## Approved Decisions

1. Customer identity is normalized Kazakhstan `+7` phone within one
   Organization. The database enforces unique `(organization_id, phone_e164)`;
   there is no global identity or automatic cross-tenant merge.
2. Customer email is omitted. The model remains additive for a future optional
   email requirement.
3. Booking statuses are exactly `confirmed`, `cancelled`, `completed`, and
   `no_show`. The overlap constraint includes confirmed/completed/no-show;
   historical ranges naturally stop affecting future time after `end_at`.
4. Cancellation stores required `cancelled_at` and an optional trimmed reason
   up to 500 characters, only when status is cancelled.
5. Booking source is exactly `dashboard` or `website`. Trusted wrappers set it;
   no speculative channels are added.
6. Active members may read. Only an active owner may create, cancel,
   reschedule, complete, or mark no-show. Admin and Staff mutation expansion is
   deferred.
7. Required immutable snapshots are price, duration, KZT currency, RU/KK
   Service names, Customer name/phone, and timezone. Browser snapshot values
   are never accepted.
8. Rescheduling updates the same confirmed Booking row, preserves its ID and
   snapshots, revalidates all eligibility, and retains exclusion protection.
   No Booking history table or audit events are added.
9. Automatic confirmation is the only MVP creation mode. `pending`, `rejected`,
   and manual approval are not implemented.
10. Creation and rescheduling acquire a deterministic Staff-scoped transaction
    advisory lock after tenant/resource validation. The lock is not global and
    does not replace the exclusion constraint.

These decisions approve implementation of the database and server foundation
only. Booking UI, public booking, conversations, AI, CRM, and billing remain
outside this milestone.
