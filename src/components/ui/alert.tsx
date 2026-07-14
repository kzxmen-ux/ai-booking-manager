import { CircleAlert, CircleCheck, CircleX, Info } from "lucide-react";
import { type HTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

type AlertVariant = "info" | "success" | "warning" | "error";

const alertConfig: Record<AlertVariant, { className: string; Icon: typeof Info }> = {
  info: { className: "border-[var(--color-info-100)] bg-[var(--color-info-50)] text-[var(--color-info-700)]", Icon: Info },
  success: { className: "border-[var(--color-success-100)] bg-[var(--color-success-50)] text-[var(--color-success-700)]", Icon: CircleCheck },
  warning: { className: "border-[var(--color-warning-100)] bg-[var(--color-warning-50)] text-[var(--color-warning-700)]", Icon: CircleAlert },
  error: { className: "border-[var(--color-danger-100)] bg-[var(--color-danger-50)] text-[var(--color-danger-700)]", Icon: CircleX },
};

export function Alert({ children, className, variant = "info", ...props }: Readonly<HTMLAttributes<HTMLDivElement> & { children: ReactNode; variant?: AlertVariant }>) {
  const { className: variantClassName, Icon } = alertConfig[variant];

  return (
    <div className={cn("flex items-start gap-3 rounded-[var(--radius-md)] border px-4 py-3 text-sm leading-6", variantClassName, className)} role="alert" {...props}>
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
