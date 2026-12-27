import { reportError } from "@/lib/alerts";
import { addNote } from "@/lib/admin/review-server";
import { isId, NOTE_LIMIT, readNote } from "@/lib/admin/validation";
import { apiError, apiJson } from "@/lib/api/errors";
import { requireAdmin } from "@/lib/auth/server";

/** POST /api/admin/applications/{id}/notes (BE-10): adds a note for other admins. Body: { text }. */
export async function POST(request: Request, { params }: RouteContext<"/api/admin/applications/[id]/notes">) {
  const { user, response } = await requireAdmin();
  if (response) return response;

  const text = readNote(await request.json().catch(() => null));
  if (!text) {
    return apiError(400, "invalid-request", `Send { text } with 1 to ${NOTE_LIMIT} characters.`);
  }

  const { id } = await params;
  try {
    const application = isId(id) ? await addNote(id, text, user.id) : null;
    return application
      ? apiJson(application)
      : apiError(404, "not-found", "There is no such application.");
  } catch (error) {
    await reportError("admin notes", error);
    return apiError(500, "server-error", "Could not save the note.");
  }
}
