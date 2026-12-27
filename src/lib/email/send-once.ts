import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { canEmail } from "./config";
import { sendEmail, type EmailContent } from "./send";

export type EmailKind = "confirmation" | "accepted" | "waitlisted" | "rejected";

export type SendOutcome = "sent" | "already-sent" | "test-mode" | "failed";

/**
 * Sends an email of this kind for this application unless one was already sent (table
 * `email_log`). Safe to run twice, even at the same moment: the log row is created once, and
 * Resend's idempotency key stops a second copy. A failure leaves the row waiting, with the error,
 * for a later batch to send (BE-11). An email held back by test mode leaves no row.
 */
export async function sendOnce(
  applicationId: string,
  kind: EmailKind,
  to: string,
  content: EmailContent,
): Promise<SendOutcome> {
  if (!canEmail(to)) {
    console.info(`[email] Test mode, not sent: ${kind} for application ${applicationId}`);
    return "test-mode";
  }

  const admin = createAdminClient();
  const key = { application_id: applicationId, kind };
  const failed = (message: string): SendOutcome => {
    console.error(`[email] ${kind} for application ${applicationId} failed: ${message}`);
    return "failed";
  };

  const { error: logError } = await admin
    .from("email_log")
    .upsert({ ...key, to_address: to }, { onConflict: "application_id,kind", ignoreDuplicates: true });
  if (logError) return failed(logError.message);

  const { data: row, error: readError } = await admin
    .from("email_log")
    .select("to_address, sent_at")
    .match(key)
    .single<{ to_address: string; sent_at: string | null }>();
  if (readError) return failed(readError.message);
  if (row.sent_at) return "already-sent";

  let resendId: string | null;
  try {
    resendId = await sendEmail(row.to_address, content, `${applicationId}:${kind}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await admin.from("email_log").update({ last_error: message }).match(key);
    return failed(message);
  }
  if (resendId === null) return "test-mode";

  // Resend forgets the idempotency key after 24 hours. If this isn't saved, a later batch would
  // email the person again, so try twice, then leave a trace for an organizer to fix by hand.
  const sent = { sent_at: new Date().toISOString(), resend_id: resendId, last_error: null };
  let { error: saveError } = await admin.from("email_log").update(sent).match(key);
  if (saveError) ({ error: saveError } = await admin.from("email_log").update(sent).match(key));
  if (saveError) {
    console.error(
      `[email] ${kind} for application ${applicationId} was sent (${resendId}) but not logged. Set sent_at in email_log by hand: ${saveError.message}`,
    );
  }
  return "sent";
}
