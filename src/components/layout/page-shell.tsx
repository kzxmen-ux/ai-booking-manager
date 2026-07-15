import { AppHeader } from "@/components/layout/app-header";
import { getCurrentUser } from "@/lib/auth/current-user";

export async function PageShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const { user } = await getCurrentUser();

  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--background)] text-[var(--text-primary)]">
      <AppHeader isAuthenticated={Boolean(user)} />
      <main>{children}</main>
    </div>
  );
}
