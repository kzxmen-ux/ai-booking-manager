# Data Model

This document defines the MVP data model. Exact SQL migrations are deferred,
but the ownership, foreign-key, and lifecycle rules below are implementation
requirements.

## Shared Rules

- Every tenant-owned record contains `organization_id`.
- IDs are UUIDs. Every relationship between tenant-owned records must enforce
  that both records belong to the same Organization.
- Appointment instants are stored as `timestamptz` in UTC. Weekly working hours
  are interpreted in the Organization timezone, initially `Asia/Almaty`.
- Customer phones are normalized and stored as `phone_e164` in Kazakhstan `+7`
  format. A customer is unique by `(organization_id, phone_e164)`.
- All money uses integer minor units plus ISO currency code. MVP settings default
  to KZT.

## Organization And Membership

### Organization

- `id`, `name`, `created_by_user_id`, `created_at`, `updated_at`
- A random, non-sequential public identifier will be added with public chat
  URLs. It must not be an authorization credential.

### Organization Member

- `id`, `organization_id`, `user_id`, `role`, `status`, `created_at`
- Roles: `owner`, `admin`, `staff`.
- Membership status is `active` or `inactive`; only active membership grants
  access.
- Unique constraints: `(organization_id, user_id)` and `(organization_id, id)`.

## Business Setup

### Business Settings

One row per Organization, with `organization_id` as both primary key and FK.

- Public business name, city, address or service area, public phone
- `default_locale` (`ru` or `kk`), currency (default `KZT`), timezone (default
  `Asia/Almaty`), `booking_mode` (`request` or `automatic`)
- `public_chat_enabled`

### Service

- `id`, `organization_id`, `duration_minutes`, `price_minor`, `currency`,
  `active`, timestamps
- Duration must be positive; price cannot be negative.

### Service Translation

- `service_id`, `organization_id`, `locale`, `name`, optional `description`
- One row per `(service_id, locale)`; MVP requires Russian and Kazakh names for
  an active public service.
- `organization_id` plus `service_id` uses a composite FK to Service.

### Staff Member

- `id`, `organization_id`, `name`, `role_title`, `active`, timestamps

### Staff Service

The normalized many-to-many assignment between staff and services.

- `organization_id`, `staff_member_id`, `service_id`
- Composite foreign keys ensure both targets belong to that Organization.
- An automatic booking always requires a staff member who is active and assigned
  to the selected service. The public MVP flow requires the customer to choose
  from eligible staff.

### Working Hours And Closures

`working_hours` contains weekly staff availability blocks:

- `id`, `organization_id`, `staff_member_id`, `day_of_week`, `start_time`,
  `end_time`
- Ranges for one staff member and day cannot overlap.

`staff_closures` contains a minimal date-specific exception:

- `id`, `organization_id`, `staff_member_id`, `starts_at`, `ends_at`, optional
  reason

Availability is the intersection of an active staff member, assigned service,
weekly working hours, no closure, and no overlapping confirmed Booking. The MVP
does not support complex capacity, rooms, multi-location, or recurring leave.

## Customer Conversations

### Customer

- `id`, `organization_id`, `name`, `phone_e164`, `created_at`, `updated_at`
- Unique `(organization_id, phone_e164)`.

### Conversation

- `id`, `organization_id`, `customer_id`, `channel` (initially `website`),
  `locale`, `state`, `automation_state`, `public_token_hash`, timestamps
- `state`: `active`, `handoff`, `resolved`.
- `automation_state`: `enabled` or `paused`.
- The raw public token is generated once by the server, returned only in a
  secure, HttpOnly cookie, and never stored or logged. The database stores only
  its hash.
- The composite FK `(organization_id, customer_id)` guarantees tenant
  consistency.

### Message

- `id`, `organization_id`, `conversation_id`, `sender_type`, `content`,
  optional `structured_metadata`, `client_message_id`, `created_at`
- `sender_type`: `customer`, `ai`, `owner`, `system`.
- Customer messages require a client-generated UUID. Unique
  `(conversation_id, client_message_id)` prevents retry duplicates.
- Composite FK `(organization_id, conversation_id)` guarantees tenant
  consistency.

## Booking

Booking is the single appointment lifecycle. There are no separate Booking
Request or Confirmed Booking tables.

- `id`, `organization_id`, `customer_id`, `conversation_id`, `service_id`,
  `staff_member_id`, `start_at`, `end_at`, `customer_comment`, `status`,
  `source_channel`, `creation_idempotency_key`, timestamps
- `status`: `pending`, `confirmed`, `rejected`, `cancelled`, `completed`,
  `no_show`.
- Request mode creates `pending`; owner confirmation changes it to `confirmed`.
- Automatic mode creates `confirmed` directly only after availability succeeds.
- `start_at < end_at`; the duration must match the selected service when the
  booking is created or rescheduled.
- Composite foreign keys require Customer, Conversation, Service, and Staff to
  belong to `organization_id`. The selected staff must be assigned to Service.
- Unique `(organization_id, creation_idempotency_key)` prevents duplicate
  booking creation for one public message/action.
- A PostgreSQL exclusion constraint must prevent intersecting time ranges for
  the same `staff_member_id` where `status = 'confirmed'`. This is the final
  concurrency guard; application availability checks are advisory only.

## Integration Settings

- `id`, `organization_id`, `provider_type` (initially `generic_webhook`),
  `enabled`, non-secret configuration fields
- Webhook secrets must not be returned through tenant APIs. The exact server-only
  secret-storage mechanism is selected only when the webhook is implemented.

## Future Subscription

Payments are not implemented in MVP. A future record may track
`organization_id`, plan code, status, period dates, provider references, and
manual activation metadata. It is not an implementation requirement now.

## Tenant Consistency Requirements

The migration must use composite uniqueness and composite foreign keys wherever
a tenant-owned record refers to another tenant-owned record. Application checks
and RLS are additional layers, not substitutes for these database constraints.
