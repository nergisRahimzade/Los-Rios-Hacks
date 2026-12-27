import assert from "node:assert/strict";
import { test } from "node:test";
import { installFakes } from "./helpers";
import { confirmationEmail } from "@/lib/email/templates/confirmation";
import { decisionEmail } from "@/lib/email/templates/decision";

installFakes();

test("every email has a subject, HTML for phones, a text copy and the portal link", () => {
  const emails = [
    confirmationEmail("Ana"),
    ...(["accepted", "waitlisted", "rejected"] as const).map((decision) => decisionEmail(decision, "Ana")),
  ];
  for (const { subject, html, text } of emails) {
    assert.ok(subject);
    assert.match(html, /name="viewport"/);
    assert.match(html, /href="https:\/\/hacks\.test\/portal"/);
    assert.match(text, /Hi Ana,[\s\S]*https:\/\/hacks\.test\/portal/);
    // Unconfirmed details stay out of what people receive.
    assert.doesNotMatch(html + text, /TODO|null|undefined|example\.com/);
  }
});

test("the confirmation has the event dates", () => {
  assert.match(confirmationEmail("Ana").text, /April 24–25, 2027/);
});

test("names are escaped in HTML", () => {
  const { html } = confirmationEmail('<img src=x onerror="alert(1)">');
  assert.doesNotMatch(html, /<img/);
});

test("a missing name still reads well", () => {
  assert.match(confirmationEmail("").text, /^Hi,$/m);
});
