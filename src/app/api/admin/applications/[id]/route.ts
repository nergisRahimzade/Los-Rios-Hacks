import { reportError } from "@/lib/alerts";
import type { NextRequest } from "next/server";
import { findQueryProblem, readQuery } from "@/lib/admin/list-query";
import { openApplication } from "@/lib/admin/review-server";
import { isId } from "@/lib/admin/validation";
import { apiError, apiJson } from "@/lib/api/errors";
import { requireAdmin } from "@/lib/auth/server";

/**
 * GET /api/admin/applications/{id} (BE-10): one application to review, and its neighbors in the list
 * that the query describes.
 */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/admin/applications/[id]">) {
  const { user, response } = await requireAdmin();
  if (response) return response;

  const search = request.nextUrl.searchParams;
  const problem = findQueryProblem(search);
  if (problem) return apiError(400, "invalid-request", `Unknown ${problem}.`);

  const { id } = await params;
  try {
    const page = isId(id) ? await openApplication(id, readQuery(search), user.id) : null;
    return page ? apiJson(page) : apiError(404, "not-found", "There is no such application.");
  } catch (error) {
    await reportError("admin open", error);
    return apiError(500, "server-error", "Could not load the application.");
  }
}
