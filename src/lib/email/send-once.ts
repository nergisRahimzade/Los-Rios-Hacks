import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { EmailError, sendEmail, type EmailContent } from "./send";

export type EmailKind = "confirmation" | "accepted" | "waitlisted" | "rejected";

export type SendOutcome = "sent" | "already-sent" | "failed";

/** How many times Resend may refuse this one email before it stops being retried. With daily batches, 3 days. */
export const MAX_REFUSALS = 3;

/**
 * Whether Resend refused this email itself, such as a badly formed address, so sending it again
 * would fail the same way. Not counted: 401 and 403 (our key or domain), 429 (the limit), 5xx and
 * network errors, which fixing or waiting makes every email sendable again.
 */
export function isRefusal(error: unknown) {
  return (
    error instanceof EmailError &&
    error.status >= 400 &&
    error.status < 500 &&
    ![401, 403, 429].includes(error.status)
  );
}

/**
 * Sends an email of this kind for this application unless one was already sent (table
 * `email_log`). Safe to run twice, even at the same moment: the log row is created once, and
 * Resend's idempotency key stops a second copy. A failure leaves the row waiting, with the error,
 * for a later batch to send (BE-11). After `MAX_REFUSALS` refusals of this email, it's given up
 * (`gave_up_at`), so it stops taking a place in every day's batch.
 */
export async function sendOnce(
  applicationId: string,
  kind: EmailKind,
  to: string,
  content: EmailContent,
): Promise<SendOutcome> {
  const admin = createAdminClient();
  const key = { application_id: applicationId, kind };

  const { error: logError } = await admin
    .from("email_log")
    .upsert({ ...key, to_address: to }, { onConflict: "application_id,kind", ignoreDuplicates: true });
  if (logError) return "failed";

  const { data: row } = await admin
    .from("email_log")
    .select("to_address, sent_at, refusals, gave_up_at")
    .match(key)
    .single<{ to_address: string; sent_at: string | null; refusals: number; gave_up_at: string | null }>();
  if (!row) return "failed";
  if (row.sent_at) return "already-sent";
  if (row.gave_up_at) return "failed";

  try {
    const resendId = await sendEmail(row.to_address, content, `${applicationId}:${kind}`);
    await admin
      .from("email_log")
      .update({ sent_at: new Date().toISOString(), resend_id: resendId, last_error: null })
      .match(key);
    return "sent";
  } catch (error) {
    const refusals = isRefusal(error) ? row.refusals + 1 : row.refusals;
    await admin
      .from("email_log")
      .update({
        last_error: error instanceof Error ? error.message : String(error),
        refusals,
        gave_up_at: refusals >= MAX_REFUSALS ? new Date().toISOString() : null,
      })
      .match(key);
    return "failed";
  }
}
