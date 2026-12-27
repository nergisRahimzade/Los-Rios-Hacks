import assert from "node:assert/strict";
import { test } from "node:test";
import { buildList, unreleasedVersion } from "@/lib/admin/list";
import { findQueryProblem, readQuery } from "@/lib/admin/list-query";
import { sampleApplications } from "@/lib/admin/sample-applications";
import { toApplicationRow, type StoredRow } from "@/lib/admin/server";
import { isDecision } from "@/lib/admin/decision";
import type { ListQuery } from "@/lib/admin/types";

/** The 100 sample applications, as the database would return them. */
const stored: StoredRow[] = sampleApplications.map(({ id, answers, status, submittedAt, reviews }) => ({
  id,
  first_name: String(answers.firstName),
  last_name: String(answers.lastName),
  email: String(answers.email),
  school: String(answers.school),
  school_other: answers.schoolOther ? String(answers.schoolOther) : null,
  status: status === "submitted" ? "submitted" : "in_review",
  submitted_at: submittedAt.replace("Z", "+00:00"),
  decision: isDecision(status) ? status : null,
  released_decision: null,
  scores: reviews.map(({ scores }) => scores),
}));
const everyone = stored.map(toApplicationRow);

const list = (query: Partial<ListQuery> = {}) =>
  buildList(everyone, 14, { search: "", sort: "newest", page: 1, ...query });

/** Every page of a query, one after another. */
function allPages(query: Partial<ListQuery> = {}) {
  const pages = Math.ceil(list(query).total / 20);
  return Array.from({ length: pages }, (_, index) => list({ ...query, page: index + 1 }).rows).flat();
}

test("rows keep the name, school, status and time of the application", () => {
  for (const [index, row] of everyone.entries()) {
    const sample = sampleApplications[index];
    assert.deepEqual(
      [row.name, row.email, row.school, row.schoolName, row.status, row.submittedAt],
      [sample.name, sample.email, sample.school, sample.schoolName, sample.status, sample.submittedAt],
    );
  }
});

test("five pages of 20 hold all 100 once, in every order", () => {
  for (const sort of ["newest", "oldest", "name", "highest", "lowest"] as const) {
    const rows = allPages({ sort });
    assert.equal(rows.length, 100);
    assert.equal(new Set(rows.map(({ id }) => id)).size, 100, sort);
  }
  assert.equal(list({ page: 99 }).page, 5);
});

test("sorting by time and score, with unscored ones last both ways", () => {
  const times = allPages({ sort: "oldest" }).map(({ submittedAt }) => submittedAt);
  assert.deepEqual(times, [...times].sort());
  for (const [sort, direction] of [["highest", -1], ["lowest", 1]] as const) {
    const scores = allPages({ sort }).map(({ score }) => score);
    const scored = scores.filter((score) => score !== null);
    assert.ok(scored.length > 0 && scored.length < 100);
    assert.deepEqual(scores.slice(0, scored.length), [...scored].sort((a, b) => (a - b) * direction));
  }
});

test("search finds part of a name or email, whatever the capitals, accents and word order", () => {
  const garcia = list({ search: "GARCIA" });
  assert.ok(garcia.total > 0);
  assert.equal(garcia.total, everyone.filter(({ name }) => name.includes("García")).length);
  const { name, email } = everyone[0];
  assert.ok(list({ search: name.split(" ").reverse().join(" ") }).rows.some((row) => row.email === email));
  assert.deepEqual(list({ search: email }).rows.map((row) => row.email), [email]);
  assert.equal(list({ search: "nobody-has-this" }).total, 0);
});

test("filters work alone and together, and the counts ignore them", () => {
  const accepted = allPages({ status: "accepted" });
  assert.equal(accepted.length, 20);
  assert.ok(accepted.every(({ status }) => status === "accepted"));
  const both = allPages({ status: "accepted", school: "other" });
  assert.equal(both.length, accepted.filter(({ school }) => school === "other").length);
  const { submitted, drafts, undecided, unreleased } = list({ status: "accepted", search: "ana" });
  assert.deepEqual({ submitted, drafts, undecided }, { submitted: 100, drafts: 14, undecided: 60 });
  assert.deepEqual(unreleased, { accepted: 20, waitlisted: 10, rejected: 10 });
});

test("a released decision isn't waiting, until it's changed", () => {
  const base = { ...stored[0], decision: "waitlisted", released_decision: "waitlisted" } as const;
  assert.equal(unreleasedVersion([toApplicationRow(base)]), "");
  const changed = toApplicationRow({ ...base, decision: "accepted" });
  assert.equal(changed.status, "accepted");
  assert.equal(changed.released, "waitlisted");
  assert.notEqual(unreleasedVersion([changed]), "");
});

test("the API refuses values the list doesn't know, instead of listing everyone", () => {
  const problem = (query: string) => findQueryProblem(new URLSearchParams(query));
  assert.equal(problem(""), null);
  assert.equal(problem("search=ana&status=accepted&school=UC+Davis&sort=name&page=2"), null);
  assert.equal(problem("status=draft"), "status");
  assert.equal(problem("school=Hogwarts"), "school");
  assert.equal(problem("sort=random"), "sort");
  for (const page of ["0", "-1", "1.5", "two"]) assert.equal(problem(`page=${page}`), "page");
  assert.equal(readQuery(new URLSearchParams("search=+ana+")).search, "ana");
});
