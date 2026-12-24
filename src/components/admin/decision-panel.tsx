import { useRef } from "react";
import { statusLabel } from "@/components/ui/status-badge";
import { isDecision, isUnreleased } from "@/lib/admin/decision";
import type { ApplicationDetail, Decision } from "@/lib/admin/types";
import { shortDateTimeLabel } from "@/lib/sacramento-time";
import { DecisionButtons } from "./decision-buttons";

function visibility(application: ApplicationDetail) {
  const { status, released } = application;
  if (!isDecision(status)) return "";
  if (!isUnreleased(application)) return "Released, so the applicant can see it.";
  return released
    ? `Not released. The applicant still sees the earlier decision, ${statusLabel(released)}.`
    : "Not released, so the applicant can’t see it yet.";
}

type DecisionPanelProps = {
  application: ApplicationDetail;
  onDecide: (decision: Decision | null) => Promise<void>;
};

export function DecisionPanel({ application, onDecide }: DecisionPanelProps) {
  const { status, released, decided } = application;
  const summary = useRef<HTMLDivElement>(null);

  return (
    <>
      <div ref={summary} tabIndex={-1} aria-live="polite" className="mb-3 outline-none">
        {decided ? (
          <>
            <p>
              <strong>{statusLabel(status)}</strong> by {decided.by},{" "}
              {shortDateTimeLabel(decided.at)}
            </p>
            <p className="text-base">{visibility(application)}</p>
          </>
        ) : (
          <p>No decision yet.</p>
        )}
      </div>
      <DecisionButtons
        current={status}
        canRemove={isDecision(status) && !released}
        onDecide={async (decision) => {
          await onDecide(decision);
          // "Remove decision" is about to disappear.
          if (!decision) summary.current?.focus();
        }}
      />
    </>
  );
}
