import { forwardRef, type InputHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, hasError = false, ...props },
  ref,
) {
  return (
    <input
      className={cn(
        "min-h-12 w-full rounded-[var(--radius-md)] border bg-[var(--surface)] px-3 text-base text-[var(--text-primary)] shadow-[var(--shadow-xs)] transition-[border-color,box-shadow] duration-[var(--duration-fast)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--color-primary-600)] disabled:cursor-not-allowed disabled:bg-[var(--surface-muted)] disabled:text-[var(--text-disabled)]",
        hasError ? "border-[var(--color-danger-600)]" : "border-[var(--border)]",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
