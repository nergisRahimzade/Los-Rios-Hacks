import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { AdminStatus, Decision } from "@/lib/admin/types";

const choices: { decision: Decision; label: string }[] = [
  { decision: "accepted", label: "Accept" },
  { decision: "waitlisted", label: "Waitlist" },
  { decision: "rejected", label: "Reject" },
];

type DecisionButtonsProps = {
  /** Highlights the decision an application already has. */
  current?: AdminStatus;
  canRemove: boolean;
  onDecide: (decision: Decision | null) => Promise<void>;
};

/** Saves right away. Nothing here reaches hackers, so a wrong click is easy to put right. */
export function DecisionButtons({ current, canRemove, onDecide }: DecisionButtonsProps) {
  /** The button that was pressed, while its decision is being saved. */
  const [saving, setSaving] = useState<Decision | "none">();
  const [failed, setFailed] = useState(false);

  async function decide(decision: Decision | null) {
    if (saving || (decision && decision === current)) return;
    setSaving(decision ?? "none");
    setFailed(false);
    try {
      await onDecide(decision);
    } catch {
      setFailed(true);
    } finally {
      setSaving(undefined);
    }
  }

  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] items-center gap-2 sm:flex sm:flex-wrap">
        {choices.map(({ decision, label }) => (
          <Button
            key={decision}
            variant={decision === current ? "primary" : "secondary"}
            aria-pressed={current && decision === current}
            loading={saving === decision}
            onClick={() => decide(decision)}
            className="max-sm:px-2!"
          >
            {label}
          </Button>
        ))}
        {canRemove && (
          <Button variant="quiet" loading={saving === "none"} onClick={() => decide(null)}>
            Remove decision
          </Button>
        )}
      </div>
      <p role="alert" className="font-semibold text-ember">
        {failed && "The decision wasn’t saved. Check your connection and try again."}
      </p>
    </>
  );
}
