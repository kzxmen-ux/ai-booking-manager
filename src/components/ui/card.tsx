import { type HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Card({ className, ...props }: Readonly<HTMLAttributes<HTMLElement>>) {
  return (
    <section
      className={cn("rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-xs)]", className)}
      {...props}
    />
  );
}
