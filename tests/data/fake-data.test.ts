import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { buildFakeData, toSeedSql } from "@/lib/admin/fake-data";
import { findAllErrors } from "@/lib/validation/application";

const { accounts, applications } = buildFakeData();
const submitted = applications.filter((application) => application.status !== "draft");

test("100 submitted applications, and drafts besides", () => {
  assert.equal(submitted.length, 100);
  assert.ok(applications.length > 100);
});

test("every submitted answer passes the same rules the form and the API use", () => {
  for (const application of submitted) {
    assert.deepEqual(findAllErrors(application.answers), {}, application.id);
  }
});

test("every status and both released and unreleased decisions are covered", () => {
  const kinds = new Set(
    applications.map((a) =>
      a.decision ? `${a.decision.decision}:${a.decision.released}` : a.status,
    ),
  );
  for (const kind of [
    "draft", "submitted", "in_review",
    "accepted:true", "accepted:false", "waitlisted:true", "waitlisted:false",
    "rejected:true", "rejected:false",
  ]) {
    assert.ok(kinds.has(kind), kind);
  }
});

test("long answers and blank optional questions are covered", () => {
  const longest = Math.max(...submitted.map((a) => String(a.answers.whyAttend).length));
  assert.ok(longest > 850 && longest <= 900, `longest is ${longest}`);
  assert.ok(submitted.some((a) => !("portfolio" in a.answers) && !("gender" in a.answers)));
});

test("ids and emails are unique, and every fake id is easy to spot", () => {
  const ids = [...accounts.map((a) => a.id), ...applications.map((a) => a.id)];
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => id.startsWith("0da7")));
  assert.equal(new Set(accounts.map((a) => a.email)).size, accounts.length);
  assert.ok(accounts.every((a) => a.email.endsWith("@example.com")));
});

test("supabase/seed/fake-applications.sql is up to date (run npm run seed:build)", () => {
  const file = readFileSync(join(import.meta.dirname, "../../supabase/seed/fake-applications.sql"), "utf8");
  assert.equal(file, toSeedSql(buildFakeData()));
});
