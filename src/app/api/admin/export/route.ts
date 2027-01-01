import type { NextRequest } from "next/server";
import { reportError } from "@/lib/alerts";
import { apiError } from "@/lib/api/errors";
import { requireAdmin } from "@/lib/auth/server";
import { applicationsCsv, totals } from "@/lib/admin/export";
import { loadExportRows } from "@/lib/admin/export-server";
import { readQuery } from "@/lib/admin/list-query";
import { today } from "@/lib/sacramento-time";

export const maxDuration = 60;

/**
 * GET /api/admin/export: the admin list as CSV (BE-12), with the same search, filters and sorting
 * as the page, and every page at once. `?totals=1` gives counts by status, school, shirt size and
 * dietary need instead (DA-11).
 */
export async function GET(request: NextRequest) {
  const { response } = await requireAdmin();
  if (response) return response;

  const params = request.nextUrl.searchParams;
  const wantsTotals = params.get("totals") === "1";
  try {
    const rows = await loadExportRows(readQuery(params));
    const name = `los-rios-hacks-${wantsTotals ? "totals" : "applications"}-${today()}.csv`;
    return new Response(wantsTotals ? totals(rows) : applicationsCsv(rows), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${name}"`,
        // Personal data: never kept by a browser or a CDN.
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    await reportError("admin export", error);
    return apiError(500, "server-error", "Could not make the export.");
  }
}
