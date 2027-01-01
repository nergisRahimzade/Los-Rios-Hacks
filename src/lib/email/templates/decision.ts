import { event } from "../../../../content/event";
import { statusMessages } from "../../../../content/portal";
import type { Decision } from "@/lib/admin/types";
import { emailLayout } from "./layout";

const subjects: Record<Decision, string> = {
  accepted: `You’re in! Your ${event.name} decision`,
  waitlisted: `Your ${event.name} decision: waitlist`,
  rejected: `Your ${event.name} decision`,
};

/**
 * Sent once per hacker when decisions are released (BE-11). It uses the portal's words, so the
 * email and the portal always say the same thing.
 */
export function decisionEmail(decision: Decision, firstName: string) {
  const message = statusMessages[decision === "rejected" ? "not_accepted" : decision];
  return emailLayout({
    subject: subjects[decision],
    greeting: firstName ? `Hi ${firstName},` : "Hi,",
    paragraphs: [message.title, message.text],
    link: { label: "Open your hacker portal", path: "/hacker-portal" },
  });
}
