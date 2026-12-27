import { cx } from "@/lib/cx";

/** Labels shown to people. What hackers may see before release is decided by the page. */
const statuses = {
  draft: { label: "Draft", colors: "bg-mist text-night" },
  submitted: { label: "Submitted", colors: "bg-glint text-night" },
  received: { label: "Received", colors: "bg-glint text-night" },
  in_review: { label: "In review", colors: "bg-lilac text-night" },
  accepted: { label: "Accepted", colors: "bg-moss text-night" },
  waitlisted: { label: "Waitlisted", colors: "bg-gold text-night" },
  /** What hackers see instead of "Rejected". */
  not_accepted: { label: "Not accepted", colors: "bg-mist text-night" },
  rejected: { label: "Rejected", colors: "bg-ember text-mist" },
};

export type Status = keyof typeof statuses;

export const statusLabel = (status: Status) => statuses[status].label;

type StatusBadgeProps = { status: Status; loading?: boolean };

export function StatusBadge({ status, loading = false }: StatusBadgeProps) {
  const { label, colors } = statuses[status];

  return (
    <span
      aria-busy={loading || undefined}
      data-status={status}
      className={cx(
        "ui-status inline-flex min-h-8 items-center rounded-full border-2 border-night px-3 text-base font-semibold",
        loading ? "animate-pulse bg-mist text-night" : colors,
      )}
    >
      {loading ? "Loading…" : label}
    </span>
  );
}
