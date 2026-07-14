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
- Supabase service role key for future server-only operations

Authentication foundation requires these two variables in `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

The application validates both values before creating a Supabase client. When
they are absent, authentication pages display a safe configuration state rather
than attempting an invalid request. `SUPABASE_SERVICE_ROLE_KEY` is reserved for
future server-only operations and is not used by the authentication foundation.

Configure Supabase Auth URL Configuration separately from environment
variables. The Site URL and allowed redirect URLs must include
`<APP_URL>/auth/callback` so email confirmation can exchange an authorization
code for the cookie-based session. Local development uses
`http://localhost:3000/auth/callback`; production must use the deployed HTTPS
domain.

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
