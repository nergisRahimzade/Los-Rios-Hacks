import { steps, type Question } from "./application-questions";
import type { Answers } from "./application";
import { countCharacters } from "./text";

/**
 * The shape check for a draft save (PATCH /api/application). Drafts may be half-finished, so the
 * full rules wait for submit; this only refuses what no form could send.
 */
const MAX_TEXT = 10_000;
const MAX_OPTION = 200;

const questions = new Map<string, Question>(
  steps.flatMap((step) => step.groups.flatMap((group) => group.questions)).map((q) => [q.id, q]),
);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function fits(question: Question, answer: unknown): boolean {
  // An empty answer clears the question, whatever its kind.
  if (answer === "") return true;
  if (question.kind === "checklist") {
    return (
      Array.isArray(answer) &&
      answer.length <= question.options.length &&
      answer.every((item) => typeof item === "string" && countCharacters(item) <= MAX_OPTION)
    );
  }
  return typeof answer === "string" && countCharacters(answer) <= MAX_TEXT;
}

/** The changes, or null when any key isn't a question id or any answer has the wrong shape. */
export function readDraftChanges(input: unknown): Answers | null {
  if (!isRecord(input)) return null;
  const entries = Object.entries(input);
  if (entries.length > questions.size) return null;
  for (const [id, answer] of entries) {
    const question = questions.get(id);
    if (!question || !fits(question, answer)) return null;
  }
  return input as Answers;
}
