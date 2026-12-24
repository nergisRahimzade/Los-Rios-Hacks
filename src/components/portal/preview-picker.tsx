import { Select } from "@/components/ui/field";
import type { Period } from "@/lib/application/period";
import type { HackerStatus } from "@/lib/application/types";

/** What to show instead of the account's real status. */
export type PreviewView = { status: HackerStatus; period: Period };

const views: Record<string, PreviewView & { label: string }> = {
  early: { label: "Applications not open yet", status: "draft", period: "early" },
  draft: { label: "Draft", status: "draft", period: "open" },
  closed: { label: "Draft, after applications close", status: "draft", period: "closed" },
  received: { label: "Received", status: "received", period: "open" },
  in_review: { label: "In review", status: "in_review", period: "closed" },
  accepted: { label: "Accepted", status: "accepted", period: "closed" },
  waitlisted: { label: "Waitlisted", status: "waitlisted", period: "closed" },
  not_accepted: { label: "Not accepted", status: "not_accepted", period: "closed" },
};

/** Lets the team see every version of the portal. Remove it once BE-6 and BE-11 set real statuses. */
export function PreviewPicker({ onPick }: { onPick: (view: PreviewView | undefined) => void }) {
  return (
    <div className="mb-8 rounded-xl bg-butter px-4 py-3 text-base">
      <p className="mb-2">
        <strong>Preview:</strong> nobody reviews applications yet. Pick a status to see what hackers
        would see.
      </p>
      <Select
        label="Show this status"
        placeholder="My own status"
        options={Object.entries(views).map(([value, { label }]) => ({ value, label }))}
        onChange={(event) => onPick(views[event.target.value])}
      />
    </div>
  );
}
