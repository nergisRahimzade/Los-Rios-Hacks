import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { requireSupabaseEnv } from "./env";

/**
 * The Supabase client for Route Handlers and Server Components. It reads the session from the
 * request's cookies, so it acts as whoever sent the request and row level security still applies.
 * Make a new one for each request: never share it between requests.
 */
export async function createClient(): Promise<SupabaseClient> {
  const { url, key } = requireSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components can't set cookies. That's fine: the proxy (src/proxy.ts) has already
          // refreshed the session for this request.
        }
      },
    },
  });
}
