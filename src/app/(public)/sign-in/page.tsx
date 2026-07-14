import { redirect } from "next/navigation";

import { AuthForm } from "@/features/auth/components/auth-form";
import { getCurrentUser } from "@/lib/auth/current-user";

export default async function SignInPage() {
  const { configured, user } = await getCurrentUser();

  if (user) redirect("/dashboard");

  return <AuthForm configured={configured} />;
}
