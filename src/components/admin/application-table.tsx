import Link from "next/link";
import { useEffect, useRef } from "react";
import { StatusBadge } from "@/components/ui/status-badge";
import { isUnreleased } from "@/lib/admin/decision";
import { scoreLabel } from "@/lib/admin/score";
import type { ApplicationRow, ListQuery } from "@/lib/admin/types";
import { shortDateTimeLabel } from "@/lib/sacramento-time";
import { withQuery } from "@/lib/admin/list-query";

const cell = "py-3 pr-3 align-top last:pr-0";
/** Phones show these details under the name instead. */
const wideCell = `${cell} hidden md:table-cell`;
/** With very large text on a phone, the status goes under the name too. */
const statusCell = `${cell} max-[18rem]:hidden`;

function RowStatus({ row }: { row: ApplicationRow }) {
  return (
    <>
      <StatusBadge status={row.status} />
      {isUnreleased(row) && <span className="mt-1 block">Not released</span>}
    </>
  );
}

type TickBoxProps = {
  label: string;
  checked: boolean;
  /** Some of what it stands for is ticked, but not all. */
  partly?: boolean;
  onChange: (checked: boolean) => void;
};

function TickBox({ label, checked, partly = false, onChange }: TickBoxProps) {
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (input.current) input.current.indeterminate = partly;
  }, [partly]);

  return (
    <label className="-ml-2 flex size-11 cursor-pointer items-center justify-center">
      <input
        ref={input}
        type="checkbox"
        aria-label={label}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-5 scroll-mt-32 scroll-mb-56 accent-night"
      />
    </label>
  );
}

type ApplicationTableProps = {
  rows: ApplicationRow[];
  query: ListQuery;
  /** Ids of the ticked rows. */
  selected: string[];
  onSelect: (selected: string[]) => void;
};

export function ApplicationTable({ rows, query, selected, onSelect }: ApplicationTableProps) {
  const allTicked = selected.length === rows.length;

  return (
    <table className="w-full border-collapse text-left text-base">
      <caption className="sr-only">Submitted applications</caption>
      <thead className="border-b-2 border-night">
        <tr>
          <td className="w-10 align-top">
            <TickBox
              label="Select everyone on this page"
              checked={allTicked}
              partly={selected.length > 0 && !allTicked}
              onChange={(checked) => onSelect(checked ? rows.map((row) => row.id) : [])}
            />
          </td>
          <th scope="col" className={cell}>
            Applicant
          </th>
          <th scope="col" className={wideCell}>
            School
          </th>
          <th scope="col" className={wideCell}>
            Submitted
          </th>
          <th scope="col" className={wideCell}>
            Score
          </th>
          <th scope="col" className={statusCell}>
            Status
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className="border-b border-night/20 has-checked:bg-butter">
            <td className="py-1 align-top">
              <TickBox
                label={`Select ${row.name}`}
                checked={selected.includes(row.id)}
                onChange={(checked) =>
                  onSelect(
                    checked ? [...selected, row.id] : selected.filter((id) => id !== row.id),
                  )
                }
              />
            </td>
            <th scope="row" className={`${cell} font-normal wrap-anywhere`}>
              <Link
                href={withQuery(`/admin/applications/${row.id}`, query)}
                className="-mt-2 inline-flex min-h-11 scroll-mt-32 scroll-mb-56 items-center text-lg font-semibold underline decoration-2 underline-offset-4 hover:decoration-4"
              >
                {row.name}
              </Link>
              <span className="block">{row.email}</span>
              <span className="mt-1 block md:hidden">
                {row.schoolName}
                <br />
                {shortDateTimeLabel(row.submittedAt)}
                <br />
                {scoreLabel(row.score)}
              </span>
              <span className="mt-1 block min-[18rem]:hidden">
                <RowStatus row={row} />
              </span>
            </th>
            <td className={wideCell}>{row.schoolName}</td>
            <td className={wideCell}>{shortDateTimeLabel(row.submittedAt)}</td>
            <td className={`${wideCell} whitespace-nowrap`}>{scoreLabel(row.score)}</td>
            <td className={`${statusCell} whitespace-nowrap`}>
              <RowStatus row={row} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
