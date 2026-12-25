import { isSupabaseConfigured, supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";

/**
 * GET /api/health: whether this deploy can reach its Supabase project. Open it on a preview link
 * to check that the environment variables are set. It says nothing about any account.
 */
export async function GET() {
  if (!isSupabaseConfigured) {
    return Response.json({ supabase: "not-configured" }, { status: 503 });
  }
  try {
    const health = await fetch(`${supabaseUrl}/auth/v1/health`, {
      headers: { apikey: supabasePublishableKey },
      cache: "no-store",
    });
    return Response.json(
      { supabase: health.ok ? "ok" : "unreachable" },
      { status: health.ok ? 200 : 503 },
    );
  } catch {
    return Response.json({ supabase: "unreachable" }, { status: 503 });
  }
}
