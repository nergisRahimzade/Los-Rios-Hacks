import { reportError } from "@/lib/alerts";
import { decide } from "@/lib/admin/review-server";
import { readDecisions } from "@/lib/admin/validation";
import { apiError, apiJson } from "@/lib/api/errors";
import { requireAdmin } from "@/lib/auth/server";

/**
 * POST /api/admin/decisions (BE-10): decides on one or many applications, all or none. Body:
 * { ids, decision }, where a null decision takes one back. Hackers see nothing until BE-11.
 */
export async function POST(request: Request) {
  const { user, response } = await requireAdmin();
  if (response) return response;

  const input = readDecisions(await request.json().catch(() => null));
  if (!input) return apiError(400, "invalid-request", "Send { ids, decision }.");

  try {
    const changed = await decide(input.ids, input.decision, user.id);
    return changed
      ? apiJson({ changed })
      : apiError(404, "not-found", "One of these applications doesn't exist, so nothing changed.");
  } catch (error) {
    await reportError("admin decisions", error);
    return apiError(500, "server-error", "Could not save the decisions.");
  }
}
