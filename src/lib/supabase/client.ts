import { createBrowserClient } from "@supabase/ssr";

import { requireSupabasePublicConfig } from "@/lib/supabase/config";

export function createClient() {
  const { anonKey, url } = requireSupabasePublicConfig();

  return createBrowserClient(url, anonKey);
}
