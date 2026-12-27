import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Decision } from "@/lib/admin/types";
import type { Answers } from "@/lib/validation/application";
import type { HackerStatus, SavedApplication } from "./types";

/** What `applications.status` can hold. Decisions are kept apart, in week 2's decisions table. */
export type StoredStatus = "draft" | "submitted" | "in_review";

/**
 * What a hacker may know. Until a decision is released they see "in_review", even when an admin
 * has already decided (docs/schema.md, "Hacker status").
 */
export function hackerStatus(stored: StoredStatus, released: Decision | null = null): HackerStatus {
  if (released === "rejected") return "not_accepted";
  if (released) return released;
  if (stored === "draft") return "draft";
  return stored === "submitted" ? "received" : "in_review";
}

type Row = { answers: Answers; status: StoredStatus; submitted_at: string | null };

/**
 * The hacker's own application. Runs with their session, so row level security limits it to their
 * row even if `userId` were wrong. A new account gets an empty draft.
 */
export async function loadApplication(
  supabase: SupabaseClient,
  userId: string,
): Promise<SavedApplication> {
  const { data, error } = await supabase
    .from("applications")
    .select("answers, status, submitted_at")
    .eq("user_id", userId)
    .maybeSingle<Row>();
  if (error) throw new Error(`Could not load the application: ${error.message}`);
  if (!data) return { answers: {}, submittedAt: null, status: "draft" };
  return {
    answers: data.answers,
    submittedAt: data.submitted_at,
    status: hackerStatus(data.status, data.status === "draft" ? null : await releasedDecision(supabase)),
  };
}

/**
 * The hacker's own decision once it's released (BE-11), or null. The database function reads only
 * the released copy, so an unreleased decision can't reach the hacker.
 */
async function releasedDecision(supabase: SupabaseClient): Promise<Decision | null> {
  const { data, error } = await supabase.rpc("my_released_decision");
  if (error) throw new Error(`Could not load the decision: ${error.message}`);
  return (data as Decision | null) ?? null;
}
