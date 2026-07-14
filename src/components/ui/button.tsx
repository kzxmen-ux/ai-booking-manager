import { type ButtonHTMLAttributes, type ReactNode } from "react";

import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive" | "link";
type ButtonSize = "sm" | "md" | "lg" | "icon";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  loading?: boolean;
  size?: ButtonSize;
  variant?: ButtonVariant;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "border border-transparent bg-[var(--color-primary-600)] text-[var(--text-inverse)] hover:bg-[var(--color-primary-700)] active:bg-[var(--color-primary-800)]",
  secondary:
    "border border-transparent bg-[var(--surface-muted)] text-[var(--text-primary)] hover:bg-[var(--color-neutral-200)]",
  outline:
    "border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-hover)]",
  ghost: "border border-transparent bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]",
  destructive:
    "border border-transparent bg-[var(--color-danger-600)] text-[var(--text-inverse)] hover:bg-[var(--color-danger-700)]",
  link: "border border-transparent bg-transparent px-0 text-[var(--color-primary-700)] underline-offset-4 hover:underline",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-8 px-3 text-sm",
  md: "min-h-10 px-4 text-sm",
  lg: "min-h-12 px-5 text-base",
  icon: "size-11 p-0",
};

export function buttonStyles({
  className,
  size = "md",
  variant = "primary",
}: {
  className?: string;
  size?: ButtonSize;
  variant?: ButtonVariant;
}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] font-medium transition-[background-color,border-color,color,box-shadow] duration-[var(--duration-base)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
    sizeClasses[size],
    variantClasses[variant],
    className,
  );
}

export function Button({
  children,
  className,
  disabled,
  loading = false,
  size,
  type = "button",
  variant,
  ...props
}: Readonly<ButtonProps>) {
  return (
    <button
      aria-busy={loading || undefined}
      className={buttonStyles({ className, size, variant })}
      disabled={disabled || loading}
      type={type}
      {...props}
    >
      {loading ? <Spinner aria-hidden="true" size="sm" /> : null}
      {children}
    </button>
  );
}
