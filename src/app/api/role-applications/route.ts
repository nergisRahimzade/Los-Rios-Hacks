import { reportError } from "@/lib/alerts";
import { apiError, apiJson } from "@/lib/api/errors";
import { checkLimit, ipKey } from "@/lib/rate-limit";
import { saveRoleApplication } from "@/lib/roles/server";
import {
  findRoleErrors,
  readRoleApplication,
  TRAP_FIELD,
} from "@/lib/validation/role-application";

/**
 * POST /api/role-applications: a mentor, judge or sponsor application. Anyone can send one, without
 * an account. Body: { role, name, email, company, message }.
 */
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const application = readRoleApplication(body);
  if (!application) return apiError(400, "invalid-request", "Send { role, name, email }.");

  // A bot filled in the hidden field. Answer as if it worked, so it doesn't try again.
  const trap = (body as Record<string, unknown>)[TRAP_FIELD];
  if (typeof trap === "string" && trap.trim()) return apiJson({ result: "sent" }, 201);

  const fields = findRoleErrors(application);
  if (Object.keys(fields).length > 0) {
    return apiError(422, "incomplete", "Some answers are missing or need a fix.", fields);
  }

  try {
    const limited = await checkLimit("roleApplication", ipKey(request));
    if (limited) return limited;
    if ((await saveRoleApplication(application)) === "too-many") {
      return apiError(429, "rate-limited", "This email has applied for this role 3 times today.");
    }
    return apiJson({ result: "sent" }, 201);
  } catch (error) {
    await reportError("role application", error);
    return apiError(500, "server-error", "Could not save the application.");
  }
}
