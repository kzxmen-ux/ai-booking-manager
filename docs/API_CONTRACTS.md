# API Contracts

These are MVP behavior boundaries. Route names can change, but the
authorization, validation, and response rules cannot.

## Response Shape

Success:

```json
{ "ok": true, "data": {} }
```

Error:

```json
{ "ok": false, "error": { "code": "VALIDATION_ERROR" } }
```

Error codes are stable; the UI localizes them. Public server-generated fallback
replies may be localized using the conversation locale. APIs never expose stack
traces, SQL errors, provider responses, or cross-tenant existence.

## Common Requirements

- Private routes authenticate with Supabase Auth, resolve Organization context,
  check the role capability, validate input, and use RLS-aware access.
- All referenced tenant IDs must be verified against the same Organization.
- Future public routes run only on the server, validate a dedicated random
  public Organization identifier and the hashed conversation token, and never
  allow direct anonymous table access.
- Customer messages include `client_message_id`; retrying it returns the stored
  result rather than duplicating processing or bookings.
- Booking state mutations are idempotent and the database constraint decides
  final availability.

## Private Boundaries

- Organization: create organization, get active organization, update business
  settings, owner-only membership management.
- Services and staff: manage Services, Russian/Kazakh translations, Staff,
  Staff-Service assignments, weekly hours, and date closures.
- Conversations: list and read Organization conversations; owner/admin pause,
  resume, send a manual reply, hand off, and resolve.
- Bookings: list Bookings; owner/admin confirm, reject, cancel, or reschedule;
  staff have only their assigned operational Booking actions as specified in
  the tenant model.

Private collection endpoints use cursor pagination before a dashboard list is
introduced. MVP filters are limited to Organization-owned records and declared
status/date fields.

## Public Conversation Boundaries

- Start conversation: once public chat is implemented, accepts the dedicated
  random public Organization identifier, validates public chat is enabled,
  establishes the secure conversation cookie, and returns only safe
  conversation state.
- Send message: requires the conversation cookie and `client_message_id`; stores
  the customer message and returns a validated AI or fallback reply.
- Booking action: requires the same conversation cookie; validates the selected
  service, staff, phone, date/time, and booking mode; creates exactly one
  Booking state transition.
- Public cancellation or reschedule: requires the same cookie and can affect
  only a Booking linked to that Conversation.

Public endpoints never accept a raw `organization_id`, arbitrary conversation
ID, or client-provided Booking status.

## CRM Webhook Boundary

The MVP may send a versioned, server-originated generic webhook after a lead or
Booking transition. It includes an event ID, event type, and the minimal
permitted customer/booking fields. A future public Organization identifier, if
needed in that payload, must be introduced with the public route that uses it.
The configured URL must be HTTPS and webhook failure must not roll back a
successful Booking.

MVP does not implement an outbox, delivery guarantees, or retry scheduler.
Webhook signing method and payload version must be fixed before enabling this
optional integration. No additional CRM adapters are part of MVP.

## Future Billing Boundary

Payments are not implemented. Future routes require provider webhook
verification, idempotency, and a provider-independent subscription state.
