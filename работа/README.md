# AI Booking Manager

AI Booking Manager is a Kazakhstan-first SaaS MVP for beauty salons,
barbershops, and independent beauty professionals.

The product helps businesses answer customer questions, collect booking details,
handle human handoff, create bookings awaiting manual confirmation, and
automatically confirm bookings when stored availability allows it.

Medical and dental businesses are not part of the MVP.

## MVP Scope

Included:

- Website chat widget or public booking chat page
- Russian and Kazakh localization architecture
- Kazakhstan defaults: KZT, Asia/Almaty, +7 phone format
- Multi-tenant organizations
- Supabase Authentication
- Supabase PostgreSQL with Row Level Security
- Business settings, services, staff, and working hours
- Conversations with a channel field
- Human handoff
- A single Booking lifecycle for request and automatic modes
- Automatic booking with database-level overlapping-booking prevention
- Generic CRM webhook boundary
- Manual subscription activation for early customers

Excluded:

- WhatsApp, Instagram, Telegram, SMS, and email integrations
- Medical and dental workflows
- Payment implementation
- Freedom API implementation
- Speculative CRM adapters
- Phone agents and analytics modules

## Planned Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Supabase PostgreSQL
- Supabase Authentication
- Supabase Row Level Security
- Official Supabase libraries

Prisma and Better Auth are not part of the approved MVP stack.

## Documentation Map

- [MVP Scope](docs/MVP_SCOPE.md)
- [Product Requirements](docs/PRODUCT_REQUIREMENTS.md)
- [User Flows](docs/USER_FLOWS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Tenant Model](docs/TENANT_MODEL.md)
- [Data Model](docs/DATA_MODEL.md)
- [AI Behavior](docs/AI_BEHAVIOR.md)
- [Security](docs/SECURITY.md)
- [API Contracts](docs/API_CONTRACTS.md)
- [Environment](docs/ENVIRONMENT.md)
- [Payments](docs/PAYMENTS.md)
- [Roadmap](docs/ROADMAP.md)
- [Tasks](docs/TASKS.md)

## Local Development

Prerequisites:

- Node.js LTS
- npm

Install dependencies and start the local development server:

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in a browser.

Useful verification commands:

```bash
npm run lint
npm run typecheck
npm run build
```

## Current Implementation Status

The frontend foundation is scaffolded with Next.js App Router, strict
TypeScript, Tailwind CSS, ESLint, and centralized Russian/Kazakh translations.
Russian is the default locale. The public landing page, sign-in page, and
dashboard are development placeholders only.

Supabase, authentication, database schema, tenant data, conversations,
bookings, AI, CRM, billing, and analytics are not implemented yet. The next
approved implementation step is documented in [Tasks](docs/TASKS.md).
