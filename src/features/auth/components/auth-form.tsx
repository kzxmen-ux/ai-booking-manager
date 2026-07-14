"use client";

import { useSearchParams } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { useLocale } from "@/i18n/locale-provider";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "sign-in" | "sign-up";
type AuthErrorKey =
  | "emailAlreadyRegistered"
  | "emailNotConfirmed"
  | "emailRateLimitExceeded"
  | "invalidCredentials"
  | "invalidEmail"
  | "invalidProjectConfiguration"
  | "networkFailure"
  | "passwordMismatch"
  | "signUpDisabled"
  | "unavailable"
  | "weakPassword";

interface AuthErrorDetails {
  code?: string;
  name?: string;
  status?: number;
  message?: string;
}

interface AuthFormProps {
  configured: boolean;
}

function getSafeAuthError(error: AuthErrorDetails, mode: AuthMode): AuthErrorKey {
  const code = error.code?.toLowerCase();
  const normalizedMessage = error.message?.toLowerCase() ?? "";

  if (code === "email_not_confirmed" || normalizedMessage.includes("email not confirmed")) return "emailNotConfirmed";
  if (code === "user_already_exists" || code === "email_exists" || normalizedMessage.includes("already registered")) return "emailAlreadyRegistered";
  if (code === "weak_password" || normalizedMessage.includes("password")) return "weakPassword";
  if (code === "email_provider_disabled" || code === "signup_disabled") return "signUpDisabled";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || error.status === 429) return "emailRateLimitExceeded";
  if (code === "invalid_api_key" || (mode === "sign-up" && error.status === 401)) return "invalidProjectConfiguration";
  if ((code === "validation_failed" && normalizedMessage.includes("email")) || code === "email_address_invalid") return "invalidEmail";
  if (mode === "sign-in") return "invalidCredentials";

  return "unavailable";
}

function logAuthDiagnostic(operation: "signIn" | "signUp", error: AuthErrorDetails) {
  if (process.env.NODE_ENV !== "development") return;

  console.warn("Supabase Auth diagnostic", {
    errorCode: error.code ?? null,
    errorName: error.name ?? null,
    httpStatus: error.status ?? null,
    operation,
  });
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function AuthForm({ configured }: Readonly<AuthFormProps>) {
  const { translations } = useLocale();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [errorKey, setErrorKey] = useState<AuthErrorKey | "confirmationFailed" | null>(
    searchParams.get("auth_error") === "confirmation_failed" ? "confirmationFailed" : null,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isSignedUp, setIsSignedUp] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!configured) return;

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const passwordConfirmation = String(formData.get("passwordConfirmation") ?? "");

    setErrorKey(null);
    setIsSignedUp(false);

    if (!isValidEmail(email)) {
      setErrorKey("invalidEmail");
      return;
    }

    if (password.length < 6) {
      setErrorKey("weakPassword");
      return;
    }

    if (mode === "sign-up" && password !== passwordConfirmation) {
      setErrorKey("passwordMismatch");
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();
      const result =
        mode === "sign-in"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({
              email,
              password,
              options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
            });

      if (result.error) {
        logAuthDiagnostic(mode === "sign-in" ? "signIn" : "signUp", result.error);
        setErrorKey(getSafeAuthError(result.error, mode));
        return;
      }

      if (mode === "sign-up" && !result.data.session) {
        setIsSignedUp(true);
        return;
      }

      window.location.assign("/dashboard");
    } catch (error) {
      const details = error instanceof Error ? error : {};
      logAuthDiagnostic(mode === "sign-in" ? "signIn" : "signUp", details);
      setErrorKey("networkFailure");
    } finally {
      setIsLoading(false);
    }
  }

  const submitLabel = isLoading
    ? translations.signIn.loading
    : mode === "sign-in"
      ? translations.signIn.submitSignIn
      : translations.signIn.submitSignUp;

  return (
    <section className="mx-auto w-full max-w-[28.75rem] px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader
        description={translations.signIn.description}
        eyebrow={<span className="text-sm font-semibold text-[var(--color-primary-700)]">{translations.common.productName}</span>}
        title={translations.signIn.title}
      />
      <Card className="mt-8 p-5 sm:p-6">
        <div className="flex gap-2 border-b border-[var(--border)] pb-3">
          {(["sign-in", "sign-up"] as const).map((nextMode) => (
            <button
              aria-pressed={mode === nextMode}
              className="min-h-11 rounded-[var(--radius-md)] px-3 text-sm font-medium text-[var(--text-secondary)] transition-[background-color,color] duration-[var(--duration-fast)] hover:bg-[var(--surface-muted)] aria-pressed:bg-[var(--color-primary-50)] aria-pressed:text-[var(--color-primary-800)]"
              key={nextMode}
              onClick={() => {
                setErrorKey(null);
                setIsSignedUp(false);
                setMode(nextMode);
              }}
              type="button"
            >
              {nextMode === "sign-in" ? translations.signIn.signInTab : translations.signIn.signUpTab}
            </button>
          ))}
        </div>

        {!configured ? (
          <Alert className="mt-6" variant="warning">{translations.signIn.configurationRequired}</Alert>
        ) : (
          <form className="mt-6 grid gap-5" noValidate onSubmit={handleSubmit}>
            <FormField htmlFor="email" label={translations.signIn.emailLabel}>
              <Input
                autoComplete="email"
                id="email"
                name="email"
                required
                type="email"
              />
            </FormField>
            <FormField htmlFor="password" label={translations.signIn.passwordLabel}>
              <div className="relative">
                <Input
                  autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                  className="pr-12"
                  id="password"
                  minLength={6}
                  name="password"
                  required
                type={isPasswordVisible ? "text" : "password"}
              />
                <button
                  aria-label={isPasswordVisible ? translations.signIn.hidePassword : translations.signIn.showPassword}
                  className="absolute right-0 top-0 inline-flex size-12 items-center justify-center rounded-r-[var(--radius-md)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  onClick={() => setIsPasswordVisible((visible) => !visible)}
                  type="button"
                >
                  {isPasswordVisible ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
                </button>
              </div>
            </FormField>
            {mode === "sign-up" ? (
              <FormField htmlFor="passwordConfirmation" label={translations.signIn.passwordConfirmationLabel}>
                <Input
                  autoComplete="new-password"
                  id="passwordConfirmation"
                  minLength={6}
                  name="passwordConfirmation"
                  required
                  type={isPasswordVisible ? "text" : "password"}
                />
              </FormField>
            ) : null}
            {errorKey ? (
              <Alert variant="error">{translations.signIn.errors[errorKey]}</Alert>
            ) : null}
            {isSignedUp ? (
              <Alert variant="success">{translations.signIn.signedUp}</Alert>
            ) : null}
            <Button className="w-full" loading={isLoading} size="lg" type="submit">
              {submitLabel}
            </Button>
          </form>
        )}
      </Card>
    </section>
  );
}
