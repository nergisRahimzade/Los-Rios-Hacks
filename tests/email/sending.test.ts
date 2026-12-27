import assert from "node:assert/strict";
import { test } from "node:test";
import { fake, installFakes } from "./helpers";
import { sendApplicationConfirmationEmail, sendDecisionEmail } from "@/lib/email/application-emails";
import { sendEmail } from "@/lib/email/send";

installFakes();

const ana = { applicationId: "app-1", to: "ana@school.test", firstName: "Ana" };
const content = { subject: "Hi", html: "<p>Hi</p>", text: "Hi" };

test("a confirmation sends once, with a text copy, a reply-to and an idempotency key", async () => {
  assert.equal(await sendApplicationConfirmationEmail(ana), "sent");
  assert.equal(await sendApplicationConfirmationEmail(ana), "already-sent");
  assert.equal(fake.emails.length, 1);
  const [email] = fake.emails;
  assert.deepEqual(email.to, ["ana@school.test"]);
  assert.equal(email.reply_to, "team@mail.test");
  assert.equal(email.key, "app-1:confirmation");
  assert.match(email.text, /https:\/\/hacks\.test\/portal/);
  assert.match(email.html, /https:\/\/hacks\.test\/portal/);
});

test("the same decision sent twice emails once", async () => {
  assert.equal(await sendDecisionEmail({ ...ana, decision: "accepted" }), "sent");
  assert.equal(await sendDecisionEmail({ ...ana, decision: "accepted" }), "already-sent");
  assert.equal(fake.emails.length, 1);
});

test("when Resend refuses, the row waits with the error and a later try sends it", async () => {
  fake.resendStatus = 429;
  assert.equal(await sendApplicationConfirmationEmail(ana), "failed");
  assert.equal(fake.rows[0].sent_at, null);
  assert.equal(fake.rows[0].last_error, "Limit reached");
  fake.resendStatus = 200;
  assert.equal(await sendApplicationConfirmationEmail(ana), "sent");
  assert.equal(fake.rows[0].last_error, null);
});

test("saving that an email was sent is tried again if the database fails once", async () => {
  fake.failingUpdates = 1;
  assert.equal(await sendApplicationConfirmationEmail(ana), "sent");
  assert.ok(fake.rows[0].sent_at);
});

test("test mode emails only the listed addresses and logs nothing for the rest", async () => {
  process.env.EMAIL_MODE = "";
  process.env.EMAIL_TEST_RECIPIENTS = "me@school.test, Other@school.test";
  assert.equal(await sendApplicationConfirmationEmail(ana), "test-mode");
  assert.equal(fake.emails.length, 0);
  assert.equal(fake.rows.length, 0);
  assert.equal(await sendApplicationConfirmationEmail({ ...ana, to: "other@school.test" }), "sent");
});

test("only the production deploy is live by default", async () => {
  process.env.EMAIL_MODE = "";
  process.env.VERCEL_ENV = "preview";
  assert.equal(await sendEmail(ana.to, content, "k"), null);
  process.env.VERCEL_ENV = "production";
  assert.equal(await sendEmail(ana.to, content, "k"), "email-1");
  process.env.EMAIL_MODE = "test";
  assert.equal(await sendEmail(ana.to, content, "k"), null);
});

test("wrong settings fail with an error that names them", async () => {
  process.env.EMAIL_MODE = "prod";
  await assert.rejects(sendEmail(ana.to, content, "k"), /EMAIL_MODE is "prod"/);
  process.env.EMAIL_MODE = "live";
  for (const name of ["RESEND_API_KEY", "EMAIL_FROM", "NEXT_PUBLIC_SITE_URL"]) process.env[name] = "";
  await assert.rejects(sendEmail(ana.to, content, "k"), /RESEND_API_KEY.*EMAIL_FROM.*NEXT_PUBLIC_SITE_URL/);
  assert.equal(fake.emails.length, 0);
});
