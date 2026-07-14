import { type ReactNode } from "react";

interface PageHeaderProps {
  action?: ReactNode;
  eyebrow?: ReactNode;
  title: string;
  description?: string;
}

export function PageHeader({ action, description, eyebrow, title }: Readonly<PageHeaderProps>) {
  return (
    <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div className="max-w-2xl">
        {eyebrow ? <div className="mb-3">{eyebrow}</div> : null}
        <h1 className="text-3xl font-semibold leading-10 tracking-normal text-[var(--text-primary)]">{title}</h1>
        {description ? <p className="mt-3 text-base leading-6 text-[var(--text-secondary)]">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
