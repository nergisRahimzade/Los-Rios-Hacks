import Link from "next/link";
import { StatusBadge } from "@/components/ui/status-badge";
import { scoreLabel } from "@/lib/admin/score";
import type { ApplicationRow, ListQuery } from "@/lib/admin/types";
import { shortDateTimeLabel } from "@/lib/sacramento-time";
import { withQuery } from "./list-query";

const cell = "py-3 pr-3 align-top last:pr-0";
/** Phones show these details under the name instead. */
const wideCell = `${cell} hidden md:table-cell`;

export function ApplicationTable({ rows, query }: { rows: ApplicationRow[]; query: ListQuery }) {
  return (
    <table className="w-full border-collapse text-left text-base">
      <caption className="sr-only">Submitted applications</caption>
      <thead className="border-b-2 border-night">
        <tr>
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
          <th scope="col" className={cell}>
            Status
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className="border-b border-night/20">
            <th scope="row" className={`${cell} font-normal wrap-anywhere`}>
              <Link
                href={withQuery(`/admin/applications/${row.id}`, query)}
                className="inline-block py-1 text-lg font-semibold underline decoration-2 underline-offset-4 hover:decoration-4"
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
            </th>
            <td className={wideCell}>{row.schoolName}</td>
            <td className={wideCell}>{shortDateTimeLabel(row.submittedAt)}</td>
            <td className={`${wideCell} whitespace-nowrap`}>{scoreLabel(row.score)}</td>
            <td className={`${cell} whitespace-nowrap`}>
              <StatusBadge status={row.status} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
