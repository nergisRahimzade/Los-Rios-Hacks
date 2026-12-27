import "server-only";
import { contact } from "../../../content/contact";
import { EmailError } from "./errors";

/**
 * Whether this copy of the site may email anyone. Only the production deploy can, or a host that
 * sets `EMAIL_MODE=live`. Laptops and previews are in test mode: they email only the addresses in
 * `EMAIL_TEST_RECIPIENTS`, so test applications never reach real people.
 */
export function isLive() {
  const mode = process.env.EMAIL_MODE?.trim();
  if (mode === "live") return true;
  if (mode === "test") return false;
  if (mode) throw new EmailError(`EMAIL_MODE is "${mode}". Use "live" or "test", or leave it out.`, 0);
  return process.env.VERCEL_ENV === "production";
}

/** The addresses that get real emails in test mode, in lower case. */
export function testRecipients() {
  return (process.env.EMAIL_TEST_RECIPIENTS ?? "")
    .split(",")
    .map((address) => address.trim().toLowerCase())
    .filter(Boolean);
}

export const canEmail = (to: string) => isLive() || testRecipients().includes(to.trim().toLowerCase());

/** The site's address, for links in emails. */
export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

/** Everything needed to send. Throws an error that names every setting that's missing. */
export function emailSettings() {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  // contact.ts starts with a sample address. Replies must never go there.
  const teamInbox = contact.email.endsWith("@example.com") ? undefined : contact.email;
  const replyTo = process.env.EMAIL_REPLY_TO || teamInbox;

  const problems: string[] = [];
  if (!apiKey) problems.push("RESEND_API_KEY is not set");
  if (!from) problems.push("EMAIL_FROM is not set");
  if (!replyTo) problems.push("EMAIL_REPLY_TO is not set and content/contact.ts has a sample address");
  if (isLive() && /^https?:\/\/(localhost|127\.)/.test(siteUrl())) {
    problems.push("NEXT_PUBLIC_SITE_URL is missing or points to localhost, so links would not work");
  }
  if (!apiKey || !from || !replyTo || problems.length > 0) {
    throw new EmailError(`Email is not set up: ${problems.join("; ")}. See docs/email-setup.md.`, 0);
  }
  return { apiKey, from, replyTo };
}
