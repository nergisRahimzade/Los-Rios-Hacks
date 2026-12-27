import assert from "node:assert/strict";
import { test } from "node:test";
import {
  findRoleErrors,
  readRoleApplication,
  ROLE_LIMITS,
} from "@/lib/validation/role-application";

const sponsor = { role: "sponsor", name: " Ana ", email: " Ana@Example.COM ", company: " Acme ", message: "" };

test("answers are trimmed and the email is in lower case", () => {
  assert.deepEqual(readRoleApplication(sponsor), {
    role: "sponsor",
    name: "Ana",
    email: "ana@example.com",
    company: "Acme",
    linkedin: "",
    message: "",
  });
});

test("only our three roles are accepted", () => {
  for (const role of ["hacker", "admin", "", undefined, 3]) {
    assert.equal(readRoleApplication({ ...sponsor, role }), null);
  }
  for (const bad of [null, "x", 5]) assert.equal(readRoleApplication(bad), null);
});

test("sponsors need a company, and nobody else keeps one", () => {
  const without = readRoleApplication({ ...sponsor, company: "  " })!;
  assert.equal(findRoleErrors(without).company, "Enter your company or organization.");
  const mentor = readRoleApplication({ ...sponsor, role: "mentor", linkedin: "linkedin.com/in/ana" })!;
  assert.equal(mentor.company, "");
  assert.deepEqual(findRoleErrors(mentor), {});
  assert.equal(readRoleApplication({ ...sponsor, linkedin: "linkedin.com/in/ana" })!.linkedin, "");
});

test("name and email are required, and the email must be real-looking", () => {
  const blank = readRoleApplication({ role: "judge", linkedin: "linkedin.com/in/x" })!;
  assert.deepEqual(Object.keys(findRoleErrors(blank)).sort(), ["email", "name"]);
  for (const email of ["ana", "ana@", "@example.com", "ana@example"]) {
    assert.ok(findRoleErrors({ ...blank, name: "Ana", email }).email, email);
  }
});

test("each answer has a limit, counting an emoji as one character", () => {
  const fits = readRoleApplication({ ...sponsor, message: "🎉".repeat(ROLE_LIMITS.message) })!;
  assert.deepEqual(findRoleErrors(fits), {});
  const long = readRoleApplication({ ...sponsor, message: "a".repeat(ROLE_LIMITS.message + 2) })!;
  assert.equal(findRoleErrors(long).message, "Shorten this by 2 characters.");
  const name = readRoleApplication({ ...sponsor, name: "a".repeat(ROLE_LIMITS.name + 1) })!;
  assert.equal(findRoleErrors(name).name, "Shorten this by 1 character.");
});

test("null characters are removed, since Postgres can't store them", () => {
  assert.equal(readRoleApplication({ ...sponsor, message: "a\0b" })!.message, "ab");
});

test("mentors and judges need a LinkedIn link, saved as a full https address", () => {
  const judge = (linkedin?: string) =>
    readRoleApplication({ role: "judge", name: "Cy", email: "cy@example.com", linkedin })!;
  for (const [typed, saved] of [
    ["linkedin.com/in/cy", "https://linkedin.com/in/cy"],
    ["https://www.linkedin.com/in/cy-lee/", "https://www.linkedin.com/in/cy-lee/"],
    ["http://WWW.LinkedIn.com/in/cy", "https://www.linkedin.com/in/cy"],
  ]) {
    assert.equal(judge(typed).linkedin, saved, typed);
    assert.deepEqual(findRoleErrors(judge(typed)), {}, typed);
  }
  for (const bad of [undefined, "", "cy", "github.com/cy", "linkedin.com.evil.example/in/cy", "javascript:alert(1)", "https://user@linkedin.com/in/cy"]) {
    assert.ok(findRoleErrors(judge(bad)).linkedin, String(bad));
  }
});
