import assert from "node:assert/strict";
import { test } from "node:test";
import "./helpers";
import { DAILY_RESERVE, planDecisionBatch } from "@/lib/email/decision-batch";

const people = (count: number) => Array.from({ length: count }, (_, i) => ({ applicationId: `app-${i}` }));
const none = new Set<string>();

test("a batch leaves room for the other emails of the day", () => {
  const { today, waiting } = planDecisionBatch(people(150), { sentLastDay: 10, decidedIds: none });
  assert.equal(today.length, 100 - DAILY_RESERVE - 10);
  assert.equal(today.length + waiting.length, 150);
});

test("a batch never reaches 100, and is empty when the day is full", () => {
  assert.equal(planDecisionBatch(people(150), { sentLastDay: 0, decidedIds: none }, 0).today.length, 99);
  assert.equal(planDecisionBatch(people(5), { sentLastDay: 120, decidedIds: none }).today.length, 0);
});

test("daily runs email everyone exactly once, and running again adds nobody", () => {
  const decidedIds = new Set<string>();
  const emailed: string[] = [];
  let days = 0;
  for (; days < 10; days += 1) {
    const { today } = planDecisionBatch(people(150), { sentLastDay: 0, decidedIds });
    if (today.length === 0) break;
    for (const { applicationId } of today) {
      emailed.push(applicationId);
      decidedIds.add(applicationId);
    }
    // The same day again: nothing is left to send.
    assert.equal(planDecisionBatch(people(150), { sentLastDay: today.length, decidedIds }).today.length, 0);
  }
  assert.equal(days, 3);
  assert.equal(emailed.length, 150);
  assert.equal(new Set(emailed).size, 150);
});

test("someone listed twice, or already emailed another decision, is not emailed again", () => {
  const released = [{ applicationId: "a" }, { applicationId: "a" }, { applicationId: "b" }];
  const { today, waiting } = planDecisionBatch(released, { sentLastDay: 1, decidedIds: new Set(["b"]) });
  assert.deepEqual(today, [{ applicationId: "a" }]);
  assert.deepEqual(waiting, []);
});
