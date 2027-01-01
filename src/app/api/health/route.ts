import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured, supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";

/**
 * GET /api/health: whether this deploy can reach Supabase Auth and the database, and whether
 * email is set up (BE-15). Open it after a deploy, or point an uptime monitor at it: 200 when all
 * is well, 503 when not. It says nothing about any account or application.
 */

type Check = "ok" | "unreachable" | "not-configured";

async function checkAuth(): Promise<Check> {
  try {
    const health = await fetch(`${supabaseUrl}/auth/v1/health`, {
      headers: { apikey: supabasePublishableKey },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    return health.ok ? "ok" : "unreachable";
  } catch {
    return "unreachable";
  }
}

async function checkDatabase(): Promise<Check> {
  if (!process.env.SUPABASE_SECRET_KEY) return "not-configured";
  try {
    // Counts nothing and returns no rows: only whether the query runs.
    const { error } = await createAdminClient()
      .from("admins")
      .select("email", { head: true })
      .limit(1)
      .abortSignal(AbortSignal.timeout(5000));
    return error ? "unreachable" : "ok";
  } catch {
    return "unreachable";
  }
}

export async function GET() {
  if (!isSupabaseConfigured) {
    return Response.json({ supabase: "not-configured" }, { status: 503 });
  }
  const [supabase, database] = await Promise.all([checkAuth(), checkDatabase()]);
  const email: Check = process.env.RESEND_API_KEY && process.env.EMAIL_FROM ? "ok" : "not-configured";
  const healthy = supabase === "ok" && database === "ok" && email === "ok";
  return Response.json(
    {
      supabase,
      database,
      email,
      environment: process.env.VERCEL_ENV ?? "local",
      // Which commit is live, to check a deploy went out.
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
    },
    { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
