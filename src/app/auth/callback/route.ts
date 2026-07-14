import { type NextRequest, NextResponse } from "next/server";

import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const redirectUrl = request.nextUrl.clone();
  const code = request.nextUrl.searchParams.get("code");

  if (!code || !getSupabasePublicConfig()) {
    redirectUrl.pathname = "/sign-in";
    redirectUrl.search = "?auth_error=confirmation_failed";
    return NextResponse.redirect(redirectUrl);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  redirectUrl.pathname = error ? "/sign-in" : "/dashboard";
  redirectUrl.search = error ? "?auth_error=confirmation_failed" : "";

  return NextResponse.redirect(redirectUrl);
}
