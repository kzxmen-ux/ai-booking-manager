# Product Requirements

## Target Users And Promise

The MVP serves beauty salons, barbershops, and independent beauty professionals
in Kazakhstan. Medical and dental businesses are excluded.

The product answers configured customer questions, collects booking details,
creates a Booking in the correct lifecycle state, and hands the conversation to
a human instead of inventing information.

## Core Capabilities

- Organization onboarding with Russian/Kazakh localization, KZT, `Asia/Almaty`,
  and Kazakhstan `+7` phone defaults.
- Services with Russian and Kazakh translations, staff, staff-service
  assignments, weekly hours, and date closures.
- Server-secured website conversation with human handoff.
- One Booking lifecycle: `pending`, `confirmed`, `rejected`, `cancelled`,
  `completed`, `no_show`.
- Request mode: create `pending`; owner/admin confirms or rejects it.
- Automatic mode: customer selects an eligible staff member; the service creates
  `confirmed` only after current availability and a successful constrained DB
  write.
- Optional best-effort generic CRM webhook boundary and manual subscription
  activation architecture; no payment processing.

## Required Booking Data

- Customer name
- Kazakhstan phone number normalized to `+7` E.164 form
- Selected service and eligible staff member
- Preferred or confirmed date/time
- Optional customer comment
- Conversation channel and Booking status

## Acceptance Criteria

- UI copy is localization-ready; customer AI replies use Russian or Kazakh.
- Every tenant-owned relation is Organization-consistent at application, RLS,
  and foreign-key layers.
- Public visitors can access only their token-bound Conversation and Bookings.
- The AI produces valid structured proposals, while the application validates
  every field and executes every state change.
- Only a successful Booking insert or confirmation may produce a confirmation
  message to the customer.
- The database rejects overlapping confirmed Bookings for one staff member.
- Owner/admin can pause, manually reply, resume, hand off, and resolve a
  Conversation.
- Payment code, CRM outbox/retries, and additional channel integrations are not
  included.

## Deliberate MVP Decisions

- The public channel is `website`; future channels use the existing `channel`
  field but have no placeholder implementations.
- Customers select an eligible staff member before automatic booking.
- A successful automatic Booking appears in the owner/admin dashboard booking
  queue; external notifications are post-MVP.

## Unresolved Decisions

- Exact AI provider and model.
- Widget, standalone public page, or both as the first public surface.
- CRM webhook payload version and signing format before the optional integration
  is enabled.
