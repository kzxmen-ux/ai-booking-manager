import { type ReactNode } from "react";

import { Label } from "@/components/ui/label";

interface FormFieldProps {
  children: ReactNode;
  description?: string;
  error?: string;
  htmlFor: string;
  label: string;
}

export function FormField({ children, description, error, htmlFor, label }: Readonly<FormFieldProps>) {
  const descriptionId = description ? `${htmlFor}-description` : undefined;
  const errorId = error ? `${htmlFor}-error` : undefined;

  return (
    <div className="grid gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {description ? <p className="text-sm text-[var(--text-muted)]" id={descriptionId}>{description}</p> : null}
      {error ? <p className="text-sm text-[var(--color-danger-700)]" id={errorId}>{error}</p> : null}
    </div>
  );
}
