# Environment

Environment variables are documented in `.env.example`. Real values must never
be committed.

## Required MVP Categories

### App

- Public app URL
- Default locale
- Supported locales
- Default timezone
- Default currency

### Supabase

- Supabase project URL
- Supabase anon key
- Supabase service role key for server-only operations

The service role key must never be exposed to browser code.

### AI

- AI provider name
- AI API key
- AI model

The exact provider is unresolved.

### CRM

- Generic CRM webhook enabled flag
- Webhook URL
- Webhook secret

### Billing

Payments are not implemented in MVP. Future variables may include payment
provider configuration for Freedom after official documentation is reviewed.

## Kazakhstan Defaults

- `APP_DEFAULT_LOCALE=ru`
- `APP_SUPPORTED_LOCALES=ru,kk`
- `APP_DEFAULT_TIMEZONE=Asia/Almaty`
- `APP_DEFAULT_CURRENCY=KZT`
- `APP_PHONE_COUNTRY_CODE=+7`

## Unresolved Decisions

- Exact Supabase project details.
- Exact AI provider variables.
- Exact production domain.
- Exact webhook signing format.
