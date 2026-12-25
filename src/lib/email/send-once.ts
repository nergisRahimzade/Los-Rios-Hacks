import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail, type EmailContent } from "./send";

export type EmailKind = "confirmation" | "accepted" | "waitlisted" | "rejected";

export type SendOutcome = "sent" | "already-sent" | "failed";

/**
 * Sends an email of this kind for this application unless one was already sent (table
 * `email_log`). Safe to run twice, even at the same moment: the log row is created once, and
 * Resend's idempotency key stops a second copy. A failure leaves the row waiting, with the error,
 * for a later batch to send (BE-11).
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
    .select("to_address, sent_at")
    .match(key)
    .single<{ to_address: string; sent_at: string | null }>();
  if (!row) return "failed";
  if (row.sent_at) return "already-sent";

  try {
    const resendId = await sendEmail(row.to_address, content, `${applicationId}:${kind}`);
    await admin
      .from("email_log")
      .update({ sent_at: new Date().toISOString(), resend_id: resendId, last_error: null })
      .match(key);
    return "sent";
  } catch (error) {
    await admin
      .from("email_log")
      .update({ last_error: error instanceof Error ? error.message : String(error) })
      .match(key);
    return "failed";
  }
}
