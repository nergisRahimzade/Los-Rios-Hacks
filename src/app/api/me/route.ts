import { reportError } from "@/lib/alerts";
import { apiError, apiJson } from "@/lib/api/errors";
import { getRole, requireUser } from "@/lib/auth/server";
import type { Me } from "@/lib/auth/types";

/**
 * GET /api/me: the signed-in account's email and role, for showing or hiding the admin link.
 * Admin endpoints check the role again on their own.
 */
export async function GET() {
  const { user, supabase, response } = await requireUser();
  if (response) return response;
  try {
    const me: Me = { email: user.email, role: await getRole(supabase) };
    return apiJson(me);
  } catch (error) {
    await reportError("me", error);
    return apiError(500, "server-error", "Could not check the role.");
  }
}
