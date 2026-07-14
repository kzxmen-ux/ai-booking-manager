import type { User } from "@supabase/supabase-js";

import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export interface CurrentUserResult {
  configured: boolean;
  user: User | null;
}

export async function getCurrentUser(): Promise<CurrentUserResult> {
  if (!getSupabasePublicConfig()) {
    return { configured: false, user: null };
  }

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims) {
    return { configured: true, user: null };
  }

  const { data, error } = await supabase.auth.getUser();

  return { configured: true, user: error ? null : data.user };
}
