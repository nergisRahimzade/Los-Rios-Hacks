import "server-only";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseEnv } from "./env";

/**
 * A Supabase client with the secret key. It skips row level security and can read and change
 * everything, so:
 *
 * - Use it only after the code has checked who is asking (see `src/lib/auth/server.ts`).
 * - Never import it from a Client Component. The `server-only` import above makes the build fail
 *   if anyone tries, which keeps the secret key out of the browser.
 */
export function createAdminClient(): SupabaseClient {
  const { url } = requireSupabaseEnv();
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) throw new Error("SUPABASE_SECRET_KEY is not set.");

  return createSupabaseClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
