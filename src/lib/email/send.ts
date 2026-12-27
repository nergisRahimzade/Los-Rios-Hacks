import "server-only";
import { Resend } from "resend";
import { canEmail, emailSettings } from "./config";
import { EmailError } from "./errors";

/** One email, with a plain-text copy: mail filters trust emails that have both. */
export type EmailContent = { subject: string; html: string; text: string };

/**
 * Sends one email through Resend (BE-8) and returns Resend's id for it, or null when test mode
 * held it back (`./config.ts`). The same `idempotencyKey` within 24 hours sends nothing new, so a
 * send that runs twice emails once.
 */
export async function sendEmail(
  to: string,
  content: EmailContent,
  idempotencyKey: string,
): Promise<string | null> {
  if (!canEmail(to)) {
    // No address in the log: it may belong to a real person.
    console.info(`[email] Test mode, not sent: "${content.subject}"`);
    return null;
  }

  const { apiKey, from, replyTo } = emailSettings();
  const { data, error } = await new Resend(apiKey).emails.send(
    // Replies reach a person, which also helps the email look like it comes from a real team.
    { from, to: [to], replyTo, subject: content.subject, html: content.html, text: content.text },
    { idempotencyKey },
  );
  if (error) throw new EmailError(error.message, error.statusCode ?? 0);
  return data.id;
}
