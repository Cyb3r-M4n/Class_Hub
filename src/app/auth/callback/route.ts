import { NextRequest, NextResponse } from "next/server";
import { getPublicSiteUrl } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const siteUrl = getPublicSiteUrl();
  if (!siteUrl) return new NextResponse("Authentication callback is not configured.", { status: 500 });

  const destination = new URL("/connexion?error=callback", siteUrl);
  const code = request.nextUrl.searchParams.get("code");
  const requestedNext = request.nextUrl.searchParams.get("next");

  if (requestedNext) {
    try {
      const candidate = new URL(requestedNext, siteUrl);
      if (candidate.origin === siteUrl && !candidate.pathname.startsWith("//")) {
        destination.pathname = candidate.pathname;
        destination.search = candidate.search;
        destination.hash = candidate.hash;
      }
    } catch {
      // Keep the fixed local error destination.
    }
  }

  if (!code) return NextResponse.redirect(destination);

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(new URL("/connexion?error=callback", siteUrl));
    return NextResponse.redirect(destination);
  } catch {
    return NextResponse.redirect(new URL("/connexion?error=configuration", siteUrl));
  }
}
