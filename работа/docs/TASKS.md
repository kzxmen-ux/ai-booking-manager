# Tasks

## Documentation Phase

- Maintain the approved Kazakhstan MVP documentation and perform consistency
  review before scaffolding.

## Implementation Phase 1: Scaffold

1. Scaffold Next.js App Router, TypeScript, Tailwind, localization structure,
   linting, and TypeScript checks.
2. Add official Supabase server/browser utilities and Supabase Auth.

## Implementation Phase 2: Tenant Foundation

1. Create Organization, membership, settings, and role-capability schema.
2. Add composite tenant foreign keys, RLS policies, and authorization tests.
3. Implement Organization creation and onboarding atomically.

## Implementation Phase 3: Business Setup

1. Add Services with Russian/Kazakh translations.
2. Add Staff, Staff-Service assignments, weekly hours, and date closures.
3. Add request/automatic booking-mode validation.

## Implementation Phase 4: Conversations

1. Build the public website chat surface.
2. Create server-validated `website` Conversations with hashed token cookies.
3. Store deduplicated customer messages.
4. Build owner/admin conversation dashboard, handoff, manual reply, resume, and
   resolve controls.

## Implementation Phase 5: Booking

1. Create the single Booking lifecycle and pending request mode.
2. Calculate availability from Staff-Service assignments, hours, closures, and
   confirmed Bookings.
3. Add PostgreSQL exclusion constraint for overlapping confirmed Bookings.
4. Implement atomic automatic booking, confirmation, cancellation, and
   rescheduling.

## Implementation Phase 6: AI Boundary

1. Choose the AI provider and model.
2. Implement provider-neutral AI service interface.
3. Validate versioned JSON output, conversation state transitions, and message/
   Booking idempotency.
4. Add Russian/Kazakh fallbacks and handoff behavior.

## Implementation Phase 7: Optional Integration

1. If enabled, define CRM webhook payload version and signature format.
2. Implement server-originated best-effort webhook delivery without outbox or
   retries.

## Verification

- TypeScript and lint checks.
- RLS tests for every role and cross-tenant access.
- Public token tests: invalid, missing, and another Conversation's token.
- Tenant-consistency foreign-key tests.
- Concurrent overlapping Booking test.
- AI schema, idempotency, fallback, handoff, Russian, and Kazakh flow tests.
- Manual test of all user flows.

## Stop Point

Do not scaffold the Next.js application until this documentation is approved.
