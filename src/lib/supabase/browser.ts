import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseEnv } from "./env";

let client: SupabaseClient | undefined;

/**
 * The Supabase client for Client Components. It acts as the signed-in hacker, so the database's
 * row level security decides what it can read. One client is shared by the whole page.
 */
export function createClient(): SupabaseClient {
  if (!client) {
    const { url, key } = requireSupabaseEnv();
    client = createBrowserClient(url, key);
  }
  return client;
}
