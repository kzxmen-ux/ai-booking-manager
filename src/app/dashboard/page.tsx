import { redirect } from "next/navigation";

import { DashboardPlaceholder } from "@/app/dashboard/dashboard-placeholder";
import { getCurrentUser } from "@/lib/auth/current-user";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { configured, user } = await getCurrentUser();

  if (configured && !user) {
    redirect("/sign-in");
  }

  return <DashboardPlaceholder configured={configured} email={user?.email} />;
}
