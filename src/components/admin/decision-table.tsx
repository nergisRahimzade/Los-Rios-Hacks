import { useRef, useState } from "react";
import { statusLabel } from "@/components/ui/status-badge";
import { admin } from "@/lib/admin";
import { isDecision } from "@/lib/admin/decision";
import type { ApplicationRow, Decision, ListQuery } from "@/lib/admin/types";
import { count } from "@/lib/count";
import { ApplicationTable } from "./application-table";
import { DecisionButtons } from "./decision-buttons";

/** What happened, and how many of the ticked applicants it left as they were. */
function describe(decision: Decision | null, changed: number, asked: number) {
  const status = decision && statusLabel(decision).toLowerCase();
  const people = count(changed, "applicant");
  const skipped = asked - changed;
  return [
    changed > 0 && (status ? `${people} ${status}.` : `Decision removed from ${people}.`),
    skipped > 0 &&
      (status
        ? `${skipped} already ${status}.`
        : `${skipped} not changed, because there was no decision or it’s already released.`),
  ]
    .filter(Boolean)
    .join(" ");
}

type DecisionTableProps = {
  rows: ApplicationRow[];
  query: ListQuery;
  onDecided: () => void;
};

/** The applications on this page, with one decision for everyone who is ticked. */
export function DecisionTable({ rows, query, onDecided }: DecisionTableProps) {
  const [ticked, setTicked] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const summary = useRef<HTMLParagraphElement>(null);
  // Someone who left the list since being ticked must not be decided on unseen.
  const selected = rows.filter((row) => ticked.includes(row.id));

  async function decide(decision: Decision | null) {
    const ids = selected.map((row) => row.id);
    const changed = await admin.decide(ids, decision);
    setTicked((current) => current.filter((id) => !ids.includes(id)));
    setMessage(describe(decision, changed.length, ids.length));
    summary.current?.focus();
    onDecided();
  }

  return (
    <>
      {rows.length > 0 && (
        <ApplicationTable
          rows={rows}
          query={query}
          selected={selected.map((row) => row.id)}
          onSelect={(ids) => {
            setTicked(ids);
            setMessage("");
          }}
        />
      )}
      <section
        aria-label="Decide on the selected applicants"
        className={
          selected.length > 0 || message
            ? "sticky bottom-3 z-10 mt-4 flex flex-col gap-x-6 gap-y-2 rounded-2xl border-2 border-night bg-mist px-4 py-3 md:flex-row md:items-center"
            : undefined
        }
      >
        <p ref={summary} tabIndex={-1} role="status" className="font-semibold outline-none">
          {selected.length > 0 ? `${count(selected.length, "applicant")} selected` : message}
        </p>
        {selected.length > 0 && (
          <DecisionButtons
            canRemove={selected.some((row) => isDecision(row.status) && !row.released)}
            onDecide={decide}
          />
        )}
      </section>
    </>
  );
}
