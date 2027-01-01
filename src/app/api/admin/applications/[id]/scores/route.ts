import { reportError } from "@/lib/alerts";
import { saveScores } from "@/lib/admin/review-server";
import { isId, readScores } from "@/lib/admin/validation";
import { apiError, apiJson } from "@/lib/api/errors";
import { requireAdmin } from "@/lib/auth/server";

/** PUT /api/admin/applications/{id}/scores (BE-10): the signed-in admin's scores. Body: { scores }. */
export async function PUT(request: Request, { params }: RouteContext<"/api/admin/applications/[id]/scores">) {
  const { user, response } = await requireAdmin();
  if (response) return response;

  const scores = readScores(await request.json().catch(() => null));
  if (!scores) return apiError(400, "invalid-request", "Send { scores } with 1 to 5 for each criterion.");

  const { id } = await params;
  try {
    const application = isId(id) ? await saveScores(id, scores, user.id) : null;
    return application
      ? apiJson(application)
      : apiError(404, "not-found", "There is no such application.");
  } catch (error) {
    await reportError("admin scores", error);
    return apiError(500, "server-error", "Could not save the scores.");
  }
}
