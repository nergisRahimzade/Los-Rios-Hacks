import "server-only";
import { contact } from "../../../content/contact";

/** One email, with a plain-text copy: mail filters trust emails that have both. */
export type EmailContent = { subject: string; html: string; text: string };

export class EmailError extends Error {
  /** Resend's HTTP status, or 0 when the email settings are missing. 429 means try again later. */
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "EmailError";
  }
}

/**
 * Sends one email through Resend's API (BE-8) and returns Resend's id for it. The same
 * `idempotencyKey` within 24 hours sends nothing new, so a send that runs twice emails once.
 */
export async function sendEmail(
  to: string,
  content: EmailContent,
  idempotencyKey: string,
): Promise<string> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) throw new EmailError("RESEND_API_KEY or EMAIL_FROM is not set.", 0);

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({
      from,
      to: [to],
      // Replies reach a person, which also helps the email look like it comes from a real team.
      reply_to: contact.email,
      subject: content.subject,
      html: content.html,
      text: content.text,
    }),
    cache: "no-store",
  });

  const body = (await response.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!response.ok || !body.id) {
    throw new EmailError(body.message ?? `Resend answered ${response.status}.`, response.status);
  }
  return body.id;
}
