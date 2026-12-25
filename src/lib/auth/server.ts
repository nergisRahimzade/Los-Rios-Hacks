import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { apiError } from "@/lib/api/errors";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = { id: string; email: string };

/**
 * Who sent this request, checked with Supabase Auth's server, or null when no one is signed in.
 * Never trust an email or id sent in the request body: only this.
 */
export async function getCurrentUser(supabase?: SupabaseClient): Promise<CurrentUser | null> {
  const client = supabase ?? (await createClient());
  const { data, error } = await client.auth.getUser();
  if (error || !data.user?.email) return null;
  return { id: data.user.id, email: data.user.email.toLowerCase() };
}

type Signed = { user: CurrentUser; supabase: SupabaseClient; response?: never };
type Refused = { response: Response; user?: never; supabase?: never };

/**
 * For Route Handlers. Gives the signed-in user and a Supabase client acting as them, or a 401
 * response to send back:
 *
 *   const { user, supabase, response } = await requireUser();
 *   if (response) return response;
 */
export async function requireUser(): Promise<Signed | Refused> {
  const supabase = await createClient();
  const user = await getCurrentUser(supabase);
  if (!user) return { response: apiError(401, "not-signed-in", "Sign in to continue.") };
  return { user, supabase };
}
