"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/i18n/locale-provider";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface SignOutButtonProps {
  className?: string;
}

export function SignOutButton({ className }: Readonly<SignOutButtonProps>) {
  const { translations } = useLocale();
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSignOut() {
    setIsLoading(true);
    setHasError(false);
    const { error } = await createClient().auth.signOut();

    if (error) {
      setHasError(true);
      setIsLoading(false);
      return;
    }

    window.location.assign("/");
  }

  return (
    <div className="grid justify-items-start gap-3">
      <Button className={cn(className)} loading={isLoading} onClick={handleSignOut} variant="outline">
        {translations.signIn.signOut}
      </Button>
      {hasError ? (
        <Alert variant="error">{translations.signIn.errors.unavailable}</Alert>
      ) : null}
    </div>
  );
}
