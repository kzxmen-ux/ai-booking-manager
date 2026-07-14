import { type ReactNode } from "react";

import { Card } from "@/components/ui/card";

interface EmptyStateProps {
  action?: ReactNode;
  description: string;
  icon: ReactNode;
  title: string;
}

export function EmptyState({ action, description, icon, title }: Readonly<EmptyStateProps>) {
  return (
    <Card className="grid max-w-2xl justify-items-start gap-4">
      <div className="rounded-[var(--radius-lg)] bg-[var(--color-primary-50)] p-3 text-[var(--color-primary-700)]">{icon}</div>
      <div className="grid gap-2">
        <h2 className="text-xl font-semibold leading-7">{title}</h2>
        <p className="max-w-xl text-base leading-6 text-[var(--text-secondary)]">{description}</p>
      </div>
      {action}
    </Card>
  );
}
