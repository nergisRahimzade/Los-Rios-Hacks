import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Decision } from "@/lib/admin/types";
import { sendOnce, type EmailKind } from "./send-once";
import { confirmationEmail } from "./templates/confirmation";
import { decisionEmail } from "./templates/decision";

/**
 * BE-11: sends the next waiting emails that fit today's budget (a UTC day, as Resend counts it).
 * All email from our domain counts toward Resend's daily limit, including sign-in codes, so
 * `EMAIL_RESERVE` of it is kept for those and for confirmations. Half is kept: each decision email
 * links to the portal, and a hacker who signed out needs a sign-in code to open it. The rest is
 * sent oldest first; anything left waits for tomorrow's batch.
 */
const DAILY_LIMIT = Number(process.env.EMAIL_DAILY_LIMIT ?? 100);
const RESERVE = Number(process.env.EMAIL_RESERVE ?? 50);
/** Resend allows a few requests a second. */
const AT_ONCE = 4;

type Claimed = { application_id: string; kind: EmailKind; to_address: string; first_name: string };

export type BatchResult = { sent: number; failed: number };

const contentFor = ({ kind, first_name }: Claimed) =>
  kind === "confirmation" ? confirmationEmail(first_name) : decisionEmail(kind as Decision, first_name);

export async function sendEmailBatch(): Promise<BatchResult> {
  const { data, error } = await createAdminClient().rpc("claim_email_batch", {
    daily_limit: DAILY_LIMIT,
    reserve: RESERVE,
  });
  if (error) throw new Error(`Could not take the next emails: ${error.message}`);

  const queue = [...((data ?? []) as Claimed[])];
  const result: BatchResult = { sent: 0, failed: 0 };
  // A failed email keeps its claim for 15 minutes, then a later batch tries it again.
  async function worker() {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const outcome = await sendOnce(next.application_id, next.kind, next.to_address, contentFor(next));
      if (outcome === "failed") result.failed += 1;
      else result.sent += 1;
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  return result;
}

/** Decision emails released but not sent yet. */
export async function countWaitingDecisionEmails(): Promise<number> {
  const { data, error } = await createAdminClient().rpc("waiting_decision_emails");
  if (error) throw new Error(`Could not count the waiting emails: ${error.message}`);
  return data as number;
}
