import "server-only";
import { createResumeLink } from "@/lib/resume/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { reviewAnswers, type Answers } from "@/lib/validation/application";
import { findRows } from "./list";
import { loadApplicationRows, toApplicationRow, type StoredRow } from "./server";
import type { ApplicationDetail, Decision, DetailPage, ListQuery, Review } from "./types";

/**
 * Opens, scores and decides on applications (BE-10). It uses the secret key, so call these only
 * after `requireAdmin`, and pass that admin's id as `adminId`: the change history records it.
 */

/** What the function `admin_application_details` sends for each application. */
export type StoredDetail = StoredRow & {
  answers: Answers;
  resume_path: string | null;
  reviews: { reviewer_id: string; reviewer: string; scores: Review["scores"]; saved_at: string }[];
  notes: { author_id: string; author: string; text: string; written_at: string }[];
  decided: { by_id: string; by: string; at: string } | null;
};

const time = (stored: string) => new Date(stored).toISOString();

export function toApplicationDetail(
  stored: StoredDetail,
  adminId: string,
  resumeUrl: string | null,
): ApplicationDetail {
  const nameOf = (id: string, email: string) => (id === adminId ? "You" : email);
  const { decided } = stored;
  return {
    ...toApplicationRow(stored),
    answers: reviewAnswers(stored.answers),
    resumeUrl,
    reviews: stored.reviews.map(({ reviewer_id, reviewer, scores, saved_at }) => ({
      reviewer: nameOf(reviewer_id, reviewer),
      isYou: reviewer_id === adminId,
      scores,
      savedAt: time(saved_at),
    })),
    decided: decided && { by: nameOf(decided.by_id, decided.by), at: time(decided.at) },
    notes: stored.notes.map(({ author_id, author, text, written_at }) => ({
      author: nameOf(author_id, author),
      text,
      writtenAt: time(written_at),
    })),
  };
}

async function call<Result>(name: string, input: Record<string, unknown>) {
  const { data, error } = await createAdminClient().rpc(name, input);
  if (error) throw new Error(`${name} failed: ${error.message}`);
  return data as Result;
}

async function loadDetails(ids: string[], adminId: string): Promise<ApplicationDetail[]> {
  if (ids.length === 0) return [];
  const found = await call<StoredDetail[]>("admin_application_details", { target_ids: ids });
  return Promise.all(
    found.map(async (stored) => {
      const link = stored.resume_path ? await createResumeLink(stored.resume_path) : null;
      return toApplicationDetail(stored, adminId, link && link.url);
    }),
  );
}

/** Null when there's no such submitted application. */
export async function openApplication(
  id: string,
  query: ListQuery,
  adminId: string,
): Promise<DetailPage | null> {
  const [[application], rows] = await Promise.all([
    loadDetails([id], adminId),
    loadApplicationRows(),
  ]);
  // Scoring can move an application out of the filtered list, but it still needs neighbors.
  const found = findRows(rows, query, id);
  const index = found.findIndex((row) => row.id === id);
  if (!application || index === -1) return null;
  return {
    application,
    previousId: found[index - 1]?.id ?? null,
    nextId: found[index + 1]?.id ?? null,
    position: index + 1,
    total: found.length,
  };
}

/** Null when there's no such submitted application. */
export async function saveScores(id: string, scores: Review["scores"], adminId: string) {
  const input = { target_id: id, actor: adminId, new_scores: scores };
  if (!(await call<boolean>("save_review", input))) return null;
  return (await loadDetails([id], adminId))[0] ?? null;
}

/** Null when there's no such submitted application. */
export async function addNote(id: string, text: string, adminId: string) {
  const input = { target_id: id, actor: adminId, note_text: text };
  if (!(await call<boolean>("add_note", input))) return null;
  return (await loadDetails([id], adminId))[0] ?? null;
}

/** The applications it changed. Null, and nothing changed, when any of them doesn't exist. */
export async function decide(ids: string[], decision: Decision | null, adminId: string) {
  const changed = await call<string[] | null>("decide_applications", {
    target_ids: ids,
    actor: adminId,
    new_decision: decision,
  });
  return changed && loadDetails(changed, adminId);
}
