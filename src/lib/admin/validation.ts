import { criteria, HIGHEST_SCORE, LOWEST_SCORE } from "../../../content/scoring";
import { countCharacters } from "@/lib/validation/text";
import { decisions, type Decision, type Review } from "./types";

/** Checks what the admin API receives. Each reader gives null for anything the pages can't send. */

/** The `notes` table has the same limit. */
export const NOTE_LIMIT = 1000;

/** The most applications one decision can cover. A page of the list has 20. */
export const DECISION_LIMIT = 100;

const fieldOf = (body: unknown, name: string): unknown =>
  typeof body === "object" && body !== null ? (body as Record<string, unknown>)[name] : undefined;

export const isId = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

/**
 * A whole score for every criterion. Others are dropped, not refused: the form also sends scores
 * saved before the rubric changed.
 */
export function readScores(body: unknown): Review["scores"] | null {
  const scores = fieldOf(body, "scores");
  const kept: Review["scores"] = {};
  for (const { id } of criteria) {
    const score = fieldOf(scores, id);
    if (typeof score !== "number" || !Number.isInteger(score)) return null;
    if (score < LOWEST_SCORE || score > HIGHEST_SCORE) return null;
    kept[id] = score;
  }
  return kept;
}

export function readNote(body: unknown): string | null {
  const text = fieldOf(body, "text");
  // Postgres can't store a null character.
  if (typeof text !== "string" || text.includes("\0")) return null;
  const note = text.trim();
  return note && countCharacters(note) <= NOTE_LIMIT ? note : null;
}

export function readDecisions(body: unknown): { ids: string[]; decision: Decision | null } | null {
  const ids = fieldOf(body, "ids");
  const value = fieldOf(body, "decision");
  // Null takes a decision back, so a missing one must not count as null.
  const decision = value === null ? null : decisions.find((item) => item === value);
  if (decision === undefined || !Array.isArray(ids) || !ids.every(isId)) return null;
  return ids.length > 0 && ids.length <= DECISION_LIMIT ? { ids, decision } : null;
}
