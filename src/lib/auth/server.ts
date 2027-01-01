import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { apiError } from "@/lib/api/errors";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "./types";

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

/**
 * Whether the signed-in user is on the approved admin list. The database decides, with
 * `public.is_admin()` (supabase/migrations/..._admins.sql), so the list never leaves it.
 */
export async function getRole(supabase: SupabaseClient): Promise<Role> {
  const { data, error } = await supabase.rpc("is_admin");
  if (error) throw new Error(`Could not check the admin role: ${error.message}`);
  return data === true ? "admin" : "hacker";
}

/**
 * For every Route Handler under /api/admin. Like `requireUser`, but also answers 403 to anyone who
 * isn't an admin. Hiding the admin link is not enough: this is the check.
 *
 *   const { user, supabase, response } = await requireAdmin();
 *   if (response) return response;
 */
export async function requireAdmin(): Promise<Signed | Refused> {
  const signed = await requireUser();
  if (signed.response) return signed;
  try {
    if ((await getRole(signed.supabase)) !== "admin") {
      return { response: apiError(403, "forbidden", "Only admins can do this.") };
    }
  } catch {
    return { response: apiError(500, "server-error", "Could not check the admin role.") };
  }
  return signed;
}
