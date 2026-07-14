import { type HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

type BadgeVariant = "neutral" | "primary" | "success" | "warning" | "danger" | "info";

const badgeClasses: Record<BadgeVariant, string> = {
  neutral: "bg-[var(--surface-muted)] text-[var(--text-secondary)]",
  primary: "bg-[var(--color-primary-100)] text-[var(--color-primary-800)]",
  success: "bg-[var(--color-success-100)] text-[var(--color-success-700)]",
  warning: "bg-[var(--color-warning-100)] text-[var(--color-warning-700)]",
  danger: "bg-[var(--color-danger-100)] text-[var(--color-danger-700)]",
  info: "bg-[var(--color-info-100)] text-[var(--color-info-700)]",
};

export function Badge({ className, variant = "neutral", ...props }: Readonly<HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }>) {
  return <span className={cn("inline-flex items-center rounded-[var(--radius-full)] px-2.5 py-1 text-xs font-medium", badgeClasses[variant], className)} {...props} />;
}
