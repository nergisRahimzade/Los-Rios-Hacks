import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { statusLabel } from "@/components/ui/status-badge";
import { admin, canRelease } from "@/lib/admin";
import { totalOf } from "@/lib/admin/decision";
import { decisions, type ApplicationList } from "@/lib/admin/types";
import { count } from "@/lib/count";

type ReleasePanelProps = {
  list: ApplicationList;
  loading: boolean;
  onReload: () => void;
};

const CHANGED = "Some decisions changed while this was open. Check the counts again.";

/** Shows how many decisions hackers can't see yet, and releases all of them at once. */
export function ReleasePanel({ list, loading, onReload }: ReleasePanelProps) {
  const { unreleased, unreleasedVersion, undecided } = list;
  const total = totalOf(unreleased);
  /** The version of the decisions that the open dialog asked about first. */
  const [askedAbout, setAskedAbout] = useState<string>();
  const hasChanged = askedAbout !== undefined && askedAbout !== unreleasedVersion;
  const [releasing, setReleasing] = useState(false);
  const [error, setError] = useState("");
  /** How many were released last time. Shown until there are new decisions. */
  const [released, setReleased] = useState(0);
  if (released > 0 && total > 0 && !loading) setReleased(0);
  const summary = useRef<HTMLParagraphElement>(null);

  async function release() {
    setReleasing(true);
    setError("");
    try {
      const result = await admin.release(unreleasedVersion);
      if (result === "changed") {
        setError(CHANGED);
        onReload();
      } else {
        flushSync(() => {
          setReleased(total);
          setAskedAbout(undefined);
          onReload();
        });
        summary.current?.focus();
      }
    } catch {
      setError("Nothing was released. Check your connection and try again.");
    } finally {
      setReleasing(false);
    }
  }

  function describe() {
    if (released > 0) return `${count(released, "decision")} released.`;
    if (total === 0) return "No decisions are waiting to be released.";
    return `${count(total, "decision")} not released yet. Applicants can’t see ${total === 1 ? "it" : "them"}.`;
  }

  return (
    <div className="my-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl border-2 border-night/20 px-4 py-3">
      <p ref={summary} tabIndex={-1} role="status" className="outline-none">
        {describe()}
      </p>
      {canRelease && (
        <Button
          disabled={total === 0}
          onClick={() => {
            setError("");
            setAskedAbout(unreleasedVersion);
          }}
        >
          Release decisions
        </Button>
      )}
      <Dialog
        open={askedAbout !== undefined}
        onClose={() => setAskedAbout(undefined)}
        title={`Release ${count(total, "decision")}?`}
        error={error || (hasChanged ? CHANGED : "")}
        loading={releasing}
        actions={
          <>
            <Button variant="secondary" disabled={releasing} onClick={() => setAskedAbout(undefined)}>
              Cancel
            </Button>
            <Button loading={releasing || loading} disabled={total === 0} onClick={release}>
              Release {total}
            </Button>
          </>
        }
      >
        <ul className="list-disc pl-6 font-semibold">
          {decisions.map((decision) => (
            <li key={decision}>
              {statusLabel(decision)}: {unreleased[decision]}
            </li>
          ))}
        </ul>
        <p className="mt-3">
          They’ll all see their decision in the portal right away, and emails follow in daily
          batches. You can’t undo this.
        </p>
        {undecided > 0 && (
          <p className="mt-3">
            {count(undecided, "application")} without a decision won’t change.
          </p>
        )}
      </Dialog>
    </div>
  );
}
