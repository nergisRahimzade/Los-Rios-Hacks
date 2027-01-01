import assert from "node:assert/strict";
import { test } from "node:test";
import { toApplicationDetail, type StoredDetail } from "@/lib/admin/review-server";
import { DECISION_LIMIT, NOTE_LIMIT, readDecisions, readNote, readScores } from "@/lib/admin/validation";
import { criteria } from "../../content/scoring";

const ID = "5b0c2a52-7c1e-4c55-9d53-0a3f0d1c7e11";
const all = <Score,>(score: Score) => Object.fromEntries(criteria.map(({ id }) => [id, score]));

test("scores need a whole 1 to 5 for every criterion", () => {
  assert.deepEqual(readScores({ scores: all(1) }), all(1));
  assert.deepEqual(readScores({ scores: all(5) }), all(5));
  for (const bad of [0, 6, 2.5, "3", null, NaN]) assert.equal(readScores({ scores: all(bad) }), null);
  const [first, ...others] = Object.entries(all(3));
  assert.ok(first);
  assert.equal(readScores({ scores: Object.fromEntries(others) }), null);
  for (const bad of [null, "x", {}, [], { scores: null }]) assert.equal(readScores(bad), null);
});

test("scores for criteria that were removed from the rubric are dropped", () => {
  assert.deepEqual(readScores({ scores: { ...all(4), retired: 2 } }), all(4));
});

test("notes are trimmed, and can't be empty or too long", () => {
  assert.equal(readNote({ text: "  Great fit.\n" }), "Great fit.");
  assert.equal(readNote({ text: "🎉".repeat(NOTE_LIMIT) }), "🎉".repeat(NOTE_LIMIT));
  for (const bad of ["", "   ", "a".repeat(NOTE_LIMIT + 1), "a\0b", 5, undefined]) {
    assert.equal(readNote({ text: bad }), null);
  }
});

test("a decision has to be named, and null has to be on purpose", () => {
  assert.deepEqual(readDecisions({ ids: [ID], decision: "accepted" }), { ids: [ID], decision: "accepted" });
  assert.deepEqual(readDecisions({ ids: [ID], decision: null }), { ids: [ID], decision: null });
  assert.equal(readDecisions({ ids: [ID] }), null);
  assert.equal(readDecisions({ ids: [ID], decision: "in_review" }), null);
  assert.equal(readDecisions({ ids: [], decision: "accepted" }), null);
  assert.equal(readDecisions({ ids: ["1"], decision: "accepted" }), null);
  assert.equal(readDecisions({ ids: Array(DECISION_LIMIT + 1).fill(ID), decision: "accepted" }), null);
});

const stored: StoredDetail = {
  id: ID,
  first_name: "Ana",
  last_name: "López",
  email: "ana@example.com",
  school: "UC Davis",
  school_other: null,
  status: "in_review",
  submitted_at: "2027-03-02T18:04:11.123456+00:00",
  decision: "accepted",
  released_decision: null,
  scores: [all(4), all(2)],
  answers: {
    firstName: "Ana",
    whyAttend: "To learn.",
    dietary: ["halal"],
    accessibility: "A seat near the front.",
    gender: "woman",
    ethnicity: ["latino"],
    emergencyName: "Someone",
    emergencyPhone: "(916) 555-0199",
    emergencyRelationship: "Friend",
  },
  resume_path: null,
  reviews: [
    { reviewer_id: "me", reviewer: "me@example.com", scores: all(4), saved_at: "2027-03-03T00:00:00+00:00" },
    { reviewer_id: "b", reviewer: "b@example.com", scores: all(2), saved_at: "2027-03-03T01:00:00+00:00" },
  ],
  notes: [{ author_id: "b", author: "b@example.com", text: "Hi", written_at: "2027-03-03T02:00:00+00:00" }],
  decided: { by_id: "b", by: "b@example.com", at: "2027-03-03T03:00:00+00:00" },
};

test("reviewers never receive sensitive answers", () => {
  assert.deepEqual(toApplicationDetail(stored, "me", null).answers, {
    firstName: "Ana",
    whyAttend: "To learn.",
  });
});

test("an opened application says who did what, with your own as You", () => {
  const detail = toApplicationDetail(stored, "me", "https://example.com/resume");
  assert.deepEqual(detail.reviews.map(({ reviewer, isYou }) => [reviewer, isYou]), [
    ["You", true],
    ["b@example.com", false],
  ]);
  assert.equal(detail.score, 3);
  assert.equal(detail.status, "accepted");
  assert.deepEqual(detail.decided, { by: "b@example.com", at: "2027-03-03T03:00:00.000Z" });
  assert.equal(detail.notes[0].author, "b@example.com");
  assert.equal(detail.submittedAt, "2027-03-02T18:04:11.123Z");
});
