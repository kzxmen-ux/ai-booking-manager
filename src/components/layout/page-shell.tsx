import { AppHeader } from "@/components/layout/app-header";

export function PageShell({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--background)] text-[var(--text-primary)]">
      <AppHeader />
      <main>{children}</main>
    </div>
  );
}
