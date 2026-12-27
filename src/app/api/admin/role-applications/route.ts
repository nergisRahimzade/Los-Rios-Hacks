import { reportError } from "@/lib/alerts";
import type { NextRequest } from "next/server";
import { apiError, apiJson } from "@/lib/api/errors";
import { requireAdmin } from "@/lib/auth/server";
import { loadRoleApplications } from "@/lib/roles/server";
import { roleIds } from "@/lib/validation/role-application";

/** GET /api/admin/role-applications?role=sponsor: every application for one role, newest first. */
export async function GET(request: NextRequest) {
  const { response } = await requireAdmin();
  if (response) return response;

  const role = roleIds.find((id) => id === request.nextUrl.searchParams.get("role"));
  if (!role) return apiError(400, "invalid-request", "Send ?role=mentor, judge or sponsor.");

  try {
    return apiJson(await loadRoleApplications(role));
  } catch (error) {
    await reportError("admin role applications", error);
    return apiError(500, "server-error", "Could not load the applications.");
  }
}
