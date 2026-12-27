/**
 * Sends sample emails to your own inbox, to check how they look and where they land (BE-8).
 *
 *   npm run email:test                          every email, to the first of EMAIL_TEST_RECIPIENTS
 *   npm run email:test -- accepted              just one
 *   npm run email:test -- all you@example.com   to another address on that list
 *
 * It runs only on your machine, always in test mode, and touches no database. Without a recipient
 * it prints the emails and sends nothing.
 */
import { existsSync } from "node:fs";
import { testRecipients } from "@/lib/email/config";
import { sendEmail } from "@/lib/email/send";
import { confirmationEmail } from "@/lib/email/templates/confirmation";
import { decisionEmail } from "@/lib/email/templates/decision";

const samples = {
  confirmation: () => confirmationEmail("Ana"),
  accepted: () => decisionEmail("accepted", "Ana"),
  waitlisted: () => decisionEmail("waitlisted", "Ana"),
  rejected: () => decisionEmail("rejected", "Ana"),
};
type Kind = keyof typeof samples;

async function main() {
  if (process.env.NODE_ENV === "production" || process.env.VERCEL || process.env.CI) {
    throw new Error("This script only runs on your own machine.");
  }
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  process.env.EMAIL_MODE = "test";

  const [choice = "all", to = testRecipients()[0]] = process.argv.slice(2);
  if (choice !== "all" && !Object.hasOwn(samples, choice)) {
    throw new Error(`Unknown email "${choice}". Use all, ${Object.keys(samples).join(", ")}.`);
  }
  if (to && !testRecipients().includes(to.toLowerCase())) {
    throw new Error(`Add ${to} to EMAIL_TEST_RECIPIENTS in .env.local first.`);
  }

  const kinds = choice === "all" ? (Object.keys(samples) as Kind[]) : [choice as Kind];
  for (const kind of kinds) {
    const content = samples[kind]();
    if (!to) {
      console.log(`--- ${kind} ---\nSubject: ${content.subject}\n\n${content.text}\n`);
      continue;
    }
    const id = await sendEmail(to, content, `test:${kind}:${crypto.randomUUID()}`);
    console.log(`${kind}: accepted by Resend (${id}). Check the inbox, then Spam.`);
  }
  if (!to) console.log("Nothing was sent. Set EMAIL_TEST_RECIPIENTS in .env.local to send these.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
