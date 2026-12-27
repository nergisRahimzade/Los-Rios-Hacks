import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Resend's free plan, across everything we send. */
export const RESEND_DAILY_LIMIT = 100;

/**
 * Kept free every day for the emails a batch can't count: sign-up and password codes, which
 * Supabase sends without telling us, and confirmations still to come.
 */
export const DAILY_RESERVE = 40;

const DAY_MS = 24 * 60 * 60 * 1000;

type SendHistory = {
  /** Confirmations and decisions sent in the last 24 hours. */
  sentLastDay: number;
  /** Applications that were already emailed a decision, whichever it was. */
  decidedIds: ReadonlySet<string>;
};

/**
 * Picks who to email a decision today (BE-11). It keeps the order given, skips anyone already
 * emailed a decision, and stays under Resend's daily limit. Run it again each day until `waiting`
 * is empty.
 */
export function planDecisionBatch<T extends { applicationId: string }>(
  released: readonly T[],
  { sentLastDay, decidedIds }: SendHistory,
  reserve = DAILY_RESERVE,
): { today: T[]; waiting: T[] } {
  const seen = new Set(decidedIds);
  const due = released.filter(({ applicationId }) => {
    if (seen.has(applicationId)) return false;
    seen.add(applicationId);
    return true;
  });
  // "Under 100 a day", so 99 at most, even with no reserve.
  const room = Math.max(0, Math.min(RESEND_DAILY_LIMIT - 1, RESEND_DAILY_LIMIT - reserve) - sentLastDay);
  return { today: due.slice(0, room), waiting: due.slice(room) };
}

/** Reads from `email_log` what `planDecisionBatch` needs. */
export async function loadSendHistory(now = new Date()): Promise<SendHistory> {
  const admin = createAdminClient();
  const dayAgo = new Date(now.getTime() - DAY_MS).toISOString();

  const { count, error: countError } = await admin
    .from("email_log")
    .select("application_id", { count: "exact", head: true })
    .gte("sent_at", dayAgo);
  // Never guess: a wrong count could go over the limit or email someone twice.
  if (countError || count === null) {
    throw new Error(`Could not count sent emails: ${countError?.message || "no count"}`);
  }

  // Supabase returns at most 1,000 rows at a time.
  const decidedIds = new Set<string>();
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin
      .from("email_log")
      .select("application_id")
      .neq("kind", "confirmation")
      .not("sent_at", "is", null)
      .order("application_id")
      .order("kind")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`Could not read sent decisions: ${error.message}`);
    for (const row of data) decidedIds.add(row.application_id);
    if (data.length < PAGE) break;
  }
  return { sentLastDay: count, decidedIds };
}
