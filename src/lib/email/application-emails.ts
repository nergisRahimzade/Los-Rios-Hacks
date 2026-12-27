import "server-only";
import type { Decision } from "@/lib/admin/types";
import { sendOnce } from "./send-once";
import { confirmationEmail } from "./templates/confirmation";
import { decisionEmail } from "./templates/decision";

/** Only what an email needs. Never pass answers: they hold sensitive details. */
type Recipient = {
  applicationId: string;
  /** The account's own, checked email address. */
  to: string;
  firstName: string;
};

/** Tells a hacker we have their application (BE-6). Safe to call twice: it emails once. */
export function sendApplicationConfirmationEmail({ applicationId, to, firstName }: Recipient) {
  return sendOnce(applicationId, "confirmation", to, confirmationEmail(firstName));
}

/**
 * Emails a released decision (BE-11). Safe to call twice with the same decision. Choose who to
 * email with `planDecisionBatch`, which also skips anyone already emailed a different decision.
 */
export function sendDecisionEmail({ applicationId, to, firstName, decision }: Recipient & { decision: Decision }) {
  return sendOnce(applicationId, decision, to, decisionEmail(decision, firstName));
}
