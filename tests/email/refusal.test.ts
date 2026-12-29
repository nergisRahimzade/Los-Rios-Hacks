import assert from "node:assert/strict";
import { test } from "node:test";
import { EmailError } from "@/lib/email/send";
import { isRefusal } from "@/lib/email/send-once";

test("Resend refusing the email itself counts toward giving up", () => {
  assert.equal(isRefusal(new EmailError("Invalid `to` field.", 422)), true);
  assert.equal(isRefusal(new EmailError("Bad request.", 400)), true);
});

test("problems on our side, the limit and outages never count", () => {
  for (const status of [0, 401, 403, 429, 500, 503]) {
    assert.equal(isRefusal(new EmailError("x", status)), false, `status ${status}`);
  }
  assert.equal(isRefusal(new TypeError("fetch failed")), false);
});
