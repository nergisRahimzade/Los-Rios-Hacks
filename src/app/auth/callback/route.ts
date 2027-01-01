import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Only a path on this site, so the link can't send someone to another website. */
function safePath(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")
    ? next
    : "/hacker-portal";
}

/**
 * GET /auth/callback: where Google sign-in comes back to. Supabase adds a one-time `code`, which
 * this swaps for a session cookie before sending the hacker on to `next`.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safePath(searchParams.get("next")), origin));
  }
  return NextResponse.redirect(new URL("/sign-in?error=callback", origin));
}
