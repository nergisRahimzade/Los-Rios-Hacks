import { event } from "../../../../content/event";
import { statusMessages } from "../../../../content/portal";
import { emailLayout } from "./layout";

/** Sent once, right after a hacker submits (BE-6, BE-8). */
export function confirmationEmail(firstName: string) {
  return emailLayout({
    subject: `We got your application to ${event.name}`,
    greeting: firstName ? `Hi ${firstName},` : "Hi,",
    paragraphs: [
      statusMessages.received.text,
      `Decisions come out at the same time for everyone, in your hacker portal and by email. The event is ${event.dateLabel}.`,
    ],
    link: { label: "Check your status", path: "/hacker-portal" },
  });
}
