# MVP Scope

## Goal

Build a narrow Kazakhstan-first AI Booking Manager for beauty salons,
barbershops, and independent beauty professionals. The core value is reliable
customer conversations and real appointment booking.

## Included

- Website chat widget or public booking page, Russian/Kazakh localization, KZT,
  `Asia/Almaty`, and +7 phone defaults.
- Supabase Auth, PostgreSQL, RLS, Organizations, memberships, and complete MVP
  role rules.
- Services with translations, staff, staff-service assignments, weekly hours,
  date closures, Customers, Conversations, Messages, and one Booking model.
- Secure public conversations through server routes, hashed conversation tokens,
  HttpOnly cookies, validation, and basic request limits.
- Human handoff and AI structured proposal validation.
- Request-mode pending Bookings and automatic confirmed Bookings with
  database-level overlap prevention.
- Optional simple generic CRM webhook boundary and future manual subscription
  state boundary.

## Excluded

- Medical and dental businesses, advice, diagnoses, or treatment workflows.
- WhatsApp, Instagram, Telegram, SMS, email, phone agents, analytics,
  multi-location, rooms, or capacity planning.
- Payment processing, Freedom integration, Stripe, recurring billing, and
  speculative CRM adapters.
- CRM transactional outbox, retries, delivery guarantees, and enterprise audit
  logging.

## MVP Success Criteria

- An owner can create an Organization and configure booking prerequisites.
- A visitor can have a Russian/Kazakh website conversation without accessing
  another visitor's or tenant's data.
- AI can answer configured facts, collect booking fields, and safely hand off.
- Request mode creates `pending`; automatic mode creates `confirmed` only after
  database-backed availability and successful persistence.
- The database prevents overlapping confirmed staff Bookings.
- Owner/admin can operate conversations and booking states within their tenant.

## Unresolved Decisions

- Exact AI provider and model.
- Widget, standalone page, or both.
- CRM webhook payload/signing format before optional enablement.
