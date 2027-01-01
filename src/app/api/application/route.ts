import { reportError } from "@/lib/alerts";
import { apiError, apiJson } from "@/lib/api/errors";
import { loadApplication } from "@/lib/application/server";
import type { SaveResult } from "@/lib/application/types";
import { requireUser } from "@/lib/auth/server";
import { checkLimit } from "@/lib/rate-limit";
import { readDraftChanges } from "@/lib/validation/draft";

/** GET /api/application: the signed-in hacker's own application (docs/api-contract.md). */
export async function GET() {
  const { user, supabase, response } = await requireUser();
  if (response) return response;
  try {
    return apiJson(await loadApplication(supabase, user.id));
  } catch (error) {
    await reportError("application load", error);
    return apiError(500, "server-error", "Could not load the application.");
  }
}

/**
 * PATCH /api/application: saves the answers that changed into the hacker's own draft. The database
 * function `save_draft` finds the draft from the session, so no one can name someone else's.
 */
export async function PATCH(request: Request) {
  const { user, supabase, response } = await requireUser();
  if (response) return response;
  const limited = await checkLimit("save", user.id);
  if (limited) return limited;

  const body: unknown = await request.json().catch(() => null);
  const changes = readDraftChanges(
    typeof body === "object" && body !== null && "changes" in body ? body.changes : null,
  );
  if (!changes) {
    return apiError(400, "invalid-request", "Send { changes } with known question ids.");
  }

  const { data, error } = await supabase.rpc("save_draft", { changes });
  if (error) {
    await reportError("application save", error);
    return apiError(500, "server-error", "Could not save the draft.");
  }
  return apiJson({ result: data as SaveResult });
}
