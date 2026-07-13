import { AppHeader } from "@/components/layout/app-header";

export function PageShell({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-[var(--color-page)] text-[var(--color-text)]">
      <AppHeader />
      <main>{children}</main>
    </div>
  );
}
