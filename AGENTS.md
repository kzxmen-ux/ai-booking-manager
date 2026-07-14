# AGENTS.md

# AI Booking Manager

## Product Overview

AI Booking Manager is a Kazakhstan-first SaaS product for small service
businesses that need reliable customer conversations and real appointment
booking.

The MVP targets:

- Beauty salons
- Barbershops
- Independent beauty professionals

Medical and dental businesses are explicitly out of scope for the MVP.

The product acts as an AI employee that can answer configured business
questions, collect booking information, create bookings in the appropriate
lifecycle state, and escalate to a human when needed.

## Kazakhstan Defaults

- Default country: Kazakhstan
- Default currency: KZT
- Default timezone: Asia/Almaty
- Phone format: Kazakhstan +7
- Required languages: Russian and Kazakh
- English may be added later

Do not hardcode Russian or Kazakh UI text throughout the application. Frontend
copy must be prepared for localization from the beginning.

## Product Philosophy

Prioritize:

1. Simplicity
2. Reliability
3. Clean architecture
4. Maintainability
5. Tenant isolation

Always build the simplest working solution that preserves the core value:
reliable customer conversations and real appointment booking.

## Tech Stack

### Frontend

- Next.js App Router
- React
- TypeScript
- Tailwind CSS

### Backend

- Next.js server code and route handlers
- Service-layer business logic
- Official Supabase libraries

### Database And Auth

- Supabase PostgreSQL
- Supabase Authentication
- Supabase Row Level Security

Do not introduce Prisma unless a concrete technical requirement justifies it.
Do not use Better Auth for the MVP.

### Payments

Payments are not part of the first MVP implementation.

The intended first payment provider is Freedom for Kazakhstan customers, but no
Freedom API behavior, recurring billing behavior, webhook shape, fee model, or
merchant capability may be assumed until official documentation and merchant
terms are reviewed.

Early subscriptions may be activated manually by the product owner.

## MVP Channels

The first customer channel is:

- Website chat widget or public booking chat page

Out of scope for MVP implementation:

- WhatsApp
- Instagram
- Telegram
- SMS
- Email inbox integrations

The conversation data model must include a channel field or equivalent so future
channels can be added without redesigning the database. Do not build placeholder
integrations for future channels.

## Multi-Tenant Model

The system is a multi-tenant SaaS from the beginning.

Use this hierarchy:

- Organization
- Organization members
- Business settings
- Services
- Staff members
- Working hours
- Customers
- Conversations
- Bookings
- Integration settings
- Future subscription

Every tenant-owned record must include an organization relationship. Users must
never be able to access data belonging to another organization. Enforce this
with application authorization and Supabase RLS.

## Booking Rules

The MVP supports two booking modes:

1. Booking request mode
   - The customer selects a preferred service and time.
   - The application creates a Booking with `pending` status.
   - The business owner manually confirms or rejects it.

2. Automatic booking mode
   - The application checks actual availability stored in the system.
   - A Booking is created with `confirmed` status only if the slot is
     available.
   - The business owner is notified.

The business chooses the booking mode in settings.

Use one Booking lifecycle: `pending`, `confirmed`, `rejected`, `cancelled`,
`completed`, and `no_show`. Only confirmed bookings reserve staff availability.
Prevent overlapping confirmed bookings at the database level. The AI must never claim an
appointment is confirmed unless the application has successfully created or
confirmed the booking.

## Human Handoff

The MVP must support human handoff.

Owners and administrators can:

- View conversations
- Pause AI replies for a conversation
- Send manual replies
- Resume AI replies
- Mark a conversation as resolved

The AI must escalate instead of inventing information when:

- The customer asks for something outside configured knowledge
- The requested time is unavailable and no valid alternative exists
- The customer is angry or requests a human
- Pricing or policy information is missing
- A system or integration error occurs

## Required Customer Data

For a booking, collect only:

- Customer name
- Phone number
- Selected service
- Preferred or confirmed date and time
- Optional customer comment
- Conversation source
- Booking status

Do not collect unnecessary sensitive data.

## AI Architecture

Use an AI service boundary:

Application -> AI Service -> Provider

The AI produces versioned, structured intent and proposed actions. The
application validates and executes operations. Never couple business logic
directly to a provider.

## CRM Architecture

The MVP supports only a generic webhook CRM integration.

Document the adapter boundary, but do not implement speculative adapters for
Bitrix24, amoCRM, HubSpot, or other providers until there is a concrete need.

## Security

Always:

- Validate inputs
- Sanitize user-controlled text where rendered
- Use environment variables for secrets
- Handle exceptions without exposing stack traces
- Enforce tenant authorization on every tenant-owned operation
- Use Supabase RLS for database isolation
- Verify webhooks where applicable
- Avoid logging sensitive conversation content unnecessarily

Never expose:

- API keys
- Supabase service role keys to the browser
- Secrets
- Stack traces
- Other tenants' data

## Code Quality

Before completing implementation tasks:

- TypeScript must compile
- Unused imports and variables must be removed
- Formatting must be consistent
- Tenant isolation must be considered
- Verification must not be skipped

## Documentation First

Before application code, maintain these documents:

- README.md
- docs/MVP_SCOPE.md
- docs/PRODUCT_REQUIREMENTS.md
- docs/USER_FLOWS.md
- docs/ARCHITECTURE.md
- docs/TENANT_MODEL.md
- docs/DATA_MODEL.md
- docs/AI_BEHAVIOR.md
- docs/SECURITY.md
- docs/API_CONTRACTS.md
- docs/ENVIRONMENT.md
- docs/PAYMENTS.md
- docs/ROADMAP.md
- docs/TASKS.md
- .env.example

## Guiding Principle

When multiple solutions exist, choose the one that is easier to maintain,
extend, understand, and verify for a solo founder building a narrow MVP.

## UI and Design

Before making any user interface or user experience changes, read and follow:

* `docs/DESIGN_SYSTEM.md`

This document is the source of truth for visual design, responsive behavior,
accessibility, localization, component consistency, and UX patterns.

Do not introduce a conflicting visual style or redesign business logic without
explicit approval.

### Required UI Workflow

- Before making any UI or UX change, read and follow `docs/DESIGN_SYSTEM.md`.
- Do not introduce visual patterns that conflict with that document.
- Do not change business logic during design work unless explicitly requested.
- All new user-facing strings must use the existing Russian and Kazakh
  localization system.
