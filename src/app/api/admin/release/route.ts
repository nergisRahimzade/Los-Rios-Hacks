import { after } from "next/server";
import { reportError } from "@/lib/alerts";
import { apiError, apiJson } from "@/lib/api/errors";
import { releaseDecisions } from "@/lib/admin/server";
import { requireAdmin } from "@/lib/auth/server";
import { sendEmailBatch } from "@/lib/email/batch";

/** The first batch of emails is sent right after the release, which can take a while. */
export const maxDuration = 60;

/**
 * POST /api/admin/release: shows every unreleased decision to its hacker at once.
 * Body: { version }, the `unreleasedVersion` of the list the admin confirmed. If any decision
 * changed since, nothing is released and this answers 409 `changed`.
 */
export async function POST(request: Request) {
  const { user, response } = await requireAdmin();
  if (response) return response;

  const body: unknown = await request.json().catch(() => null);
  const version = typeof body === "object" && body !== null && "version" in body ? body.version : null;
  if (typeof version !== "string" || !/^[0-9a-f]{64}$/.test(version)) {
    return apiError(400, "invalid-request", "Send { version } from the list.");
  }

  try {
    const released = await releaseDecisions(user.id, version);
    if (released === null) {
      return apiError(409, "changed", "Some decisions changed since the list was loaded.");
    }
    if (released > 0) {
      after(() => sendEmailBatch().catch((error) => reportError("decision emails", error)));
    }
    return apiJson({ result: "released", released });
  } catch (error) {
    await reportError("release decisions", error);
    return apiError(500, "server-error", "Nothing was released.");
  }
}
