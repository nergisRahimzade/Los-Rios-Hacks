import { reportError } from "@/lib/alerts";
import type { NextRequest } from "next/server";
import { findQueryProblem, readQuery } from "@/lib/admin/list-query";
import { listApplications } from "@/lib/admin/server";
import { apiError, apiJson } from "@/lib/api/errors";
import { requireAdmin } from "@/lib/auth/server";

/** GET /api/admin/applications (BE-9): submitted applications, searched, filtered, sorted and paged. */
export async function GET(request: NextRequest) {
  const { response } = await requireAdmin();
  if (response) return response;

  const params = request.nextUrl.searchParams;
  const problem = findQueryProblem(params);
  if (problem) return apiError(400, "invalid-request", `Unknown ${problem}.`);

  try {
    return apiJson(await listApplications(readQuery(params)));
  } catch (error) {
    await reportError("admin list", error);
    return apiError(500, "server-error", "Could not load the applications.");
  }
}
