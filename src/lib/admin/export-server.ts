import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Answers } from "@/lib/validation/application";
import type { ExportRow } from "./export";
import { findRows } from "./list";
import { loadApplicationRows } from "./server";
import type { ListQuery } from "./types";

/** How many applications' answers to load at a time. */
const CHUNK = 500;

/**
 * Every application that matches the admin's search and filters, in the list's order, with all
 * answers (BE-12). Uses the secret key, so call it only after `requireAdmin`.
 */
export async function loadExportRows(query: ListQuery): Promise<ExportRow[]> {
  const rows = findRows(await loadApplicationRows(), query);
  const details = new Map<string, { answers: Answers; resume_path: string | null }>();
  for (let start = 0; start < rows.length; start += CHUNK) {
    const ids = rows.slice(start, start + CHUNK).map((row) => row.id);
    const { data, error } = await createAdminClient().rpc("admin_application_details", { target_ids: ids });
    if (error) throw new Error(`Could not load the answers: ${error.message}`);
    for (const item of data as { id: string; answers: Answers; resume_path: string | null }[]) {
      details.set(item.id, item);
    }
  }
  return rows.flatMap((row) => {
    const found = details.get(row.id);
    // Gone since the list loaded, such as a deleted account.
    return found ? [{ ...row, answers: found.answers, hasResume: Boolean(found.resume_path) }] : [];
  });
}
