import {
  decisions,
  type AdminStatus,
  type ApplicationRow,
  type Decision,
  type DecisionCounts,
} from "./types";

export const isDecision = (status: AdminStatus): status is Decision =>
  decisions.some((decision) => decision === status);

type Decided = Pick<ApplicationRow, "status" | "released">;

/** Decided, but the hacker can't see it yet. That includes a new decision after a released one. */
export const isUnreleased = ({ status, released }: Decided) =>
  isDecision(status) && status !== released;

export function countUnreleased(rows: Decided[]): DecisionCounts {
  const counts = { accepted: 0, waitlisted: 0, rejected: 0 };
  for (const row of rows) {
    if (isDecision(row.status) && isUnreleased(row)) counts[row.status] += 1;
  }
  return counts;
}

export const totalOf = (counts: DecisionCounts) =>
  decisions.reduce((sum, decision) => sum + counts[decision], 0);
