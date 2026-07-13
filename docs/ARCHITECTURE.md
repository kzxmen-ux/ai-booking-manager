# Architecture

## Overview

The MVP is a multi-tenant Next.js application backed by Supabase PostgreSQL,
Supabase Authentication, and Supabase Row Level Security.

- UI renders localized workflows.
- Route handlers authenticate or validate public conversation tokens, validate
  input, and call small domain services.
- Domain services own authorization, conversation orchestration, availability,
  Booking transitions, and integrations.
- Supabase stores data, RLS enforces private tenant access, and database
  constraints protect tenant consistency and booking concurrency.
- AI returns structured proposals only; application services validate and
  execute them.

## Frontend And Localization

Use Next.js App Router, React, TypeScript, and Tailwind CSS. Visible UI copy is
localization-key based for Russian and Kazakh. Services use normalized
translations; public conversation locale is `ru` or `kk` and defaults to the
Organization setting when it cannot be detected.

## Supabase Access Model

Use official Supabase libraries for Auth, server user lookup, and RLS-aware
database access. RLS is enabled on every tenant-owned exposed table.

Private dashboard access uses an authenticated server/client Supabase context
and active membership policies. Public chat has no direct anonymous table
access: server route handlers validate a conversation token, then perform only
the narrowly scoped public operation. Service-role credentials are server-only;
they never replace explicit authorization checks.

## Tenant Boundary

Every tenant-owned record has `organization_id`. Application authorization, RLS,
and composite foreign keys enforce the same Organization boundary. A relation
such as Booking -> Service or Message -> Conversation is valid only when both
records share `organization_id`.

## Conversation And AI Boundary

```
Public or private request -> Conversation service -> AI service -> Provider
                                    |                    |
                                    v                    v
                           Booking/availability       JSON proposal
```

The AI service returns the versioned JSON proposal in `AI_BEHAVIOR.md`. The
conversation service validates it, enforces the state machine, deduplicates
customer messages, and decides whether a service action is allowed. The model
does not directly create bookings, modify records, call CRM webhooks, or confirm
appointments.

## Booking Boundary

`Booking` is the only appointment lifecycle record. Request mode creates
`pending`; owner/admin approval changes it to `confirmed`. Automatic mode creates
`confirmed` only after a database-backed availability check and successful write.

Availability is calculated from the assigned staff-service relationship, weekly
working hours, closures, and existing confirmed Bookings. A PostgreSQL exclusion
constraint on active staff time is the final concurrency guard against overlap.

## CRM Boundary

The MVP offers only an optional generic webhook. A server service sends one
versioned, minimal payload after a lead or Booking event. Failure is logged with
minimal metadata and never rolls back a successful Booking. There is no
transactional outbox, retry scheduler, or provider adapter in MVP.

## Billing Boundary

Payments are not implemented. Future billing keeps an internal subscription
model separate from `PaymentProvider` implementations; Freedom is only the
unverified intended first provider.

## Deliberate MVP Limits

- One public website channel (`website`), while the data model retains a channel
  field for future work.
- Customer chooses eligible staff for automatic booking.
- No multi-location, rooms, capacity planning, recurring leave, CRM delivery
  guarantees, or payment processing.
