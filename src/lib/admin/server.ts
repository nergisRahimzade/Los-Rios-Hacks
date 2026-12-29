import "server-only";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildList } from "./list";
import { averageScore } from "./score";
import type { ApplicationList, ApplicationRow, Decision, ListQuery, Review } from "./types";

/** A row of the view `admin_application_rows`. */
export type StoredRow = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  school: string | null;
  school_other: string | null;
  status: "submitted" | "in_review";
  submitted_at: string;
  decision: Decision | null;
  released_decision: Decision | null;
  scores: Review["scores"][];
};

export function toApplicationRow(row: StoredRow): ApplicationRow {
  const school = row.school ?? "";
  return {
    id: row.id,
    name: `${row.first_name ?? ""} ${row.last_name ?? ""}`.trim(),
    email: row.email ?? "",
    school,
    schoolName: school === "other" ? (row.school_other ?? "") : school,
    status: row.decision ?? row.status,
    released: row.released_decision,
    // One format for every row, so sorting them as text is sorting by time.
    submittedAt: new Date(row.submitted_at).toISOString(),
    score: averageScore(row.scores.map((scores) => ({ scores }))),
  };
}

/** Supabase returns at most this many rows at a time. */
const BATCH = 1000;

/**
 * Every submitted application, without its answers. It uses the secret key, so call it only after
 * `requireAdmin`. The list needs all of them anyway, to count decisions and to sort by score.
 */
export async function loadApplicationRows(): Promise<ApplicationRow[]> {
  const admin = createAdminClient();
  const rows: ApplicationRow[] = [];
  let lastId: string | undefined;
  for (;;) {
    let request = admin.from("admin_application_rows").select("*").order("id").limit(BATCH);
    // Continuing after an id, not a position, so a submission in between can't repeat or hide one.
    if (lastId) request = request.gt("id", lastId);
    const { data, error } = await request.overrideTypes<StoredRow[], { merge: false }>();
    if (error) throw new Error(`Could not load the applications: ${error.message}`);
    rows.push(...data.map(toApplicationRow));
    if (data.length < BATCH) return rows;
    lastId = data[data.length - 1].id;
  }
}

async function countDrafts() {
  const { count, error } = await createAdminClient()
    .from("applications")
    .select("id", { count: "exact", head: true })
    .eq("status", "draft");
  if (error || count === null) throw new Error(`Could not count the drafts: ${error?.message}`);
  return count;
}

export async function listApplications(query: ListQuery): Promise<ApplicationList> {
  const [rows, drafts] = await Promise.all([loadApplicationRows(), countDrafts()]);
  const list = buildList(rows, drafts, query);
  return { ...list, unreleasedVersion: shorten(list.unreleasedVersion) };
}

/** The version names every unreleased decision, which is long. BE-11 compares this short form. */
export const shorten = (version: string) => createHash("sha256").update(version).digest("hex");

/**
 * Releases every unreleased decision at once (BE-11), if they still match `version`. Returns how
 * many were released, or null when a decision changed since the admin's list was loaded.
 */
export async function releaseDecisions(actorId: string, version: string): Promise<number | null> {
  const { data, error } = await createAdminClient().rpc("release_decisions", {
    actor: actorId,
    seen_version: version,
  });
  if (error) throw new Error(`Could not release the decisions: ${error.message}`);
  return data as number | null;
}
