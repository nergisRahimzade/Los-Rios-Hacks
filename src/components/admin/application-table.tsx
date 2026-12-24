import { StatusBadge } from "@/components/ui/status-badge";
import type { ApplicationRow } from "@/lib/admin/types";
import { shortDateTimeLabel } from "@/lib/sacramento-time";

const cell = "py-3 pr-3 align-top last:pr-0";
/** Phones show these details under the name instead. */
const wideCell = `${cell} hidden md:table-cell`;

function score(row: ApplicationRow) {
  return row.score === null ? "Not scored" : `${row.score.toFixed(1)} of 5`;
}

export function ApplicationTable({ rows }: { rows: ApplicationRow[] }) {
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
              <span className="block text-lg font-semibold">{row.name}</span>
              <span className="block">{row.email}</span>
              <span className="mt-1 block md:hidden">
                {row.schoolName}
                <br />
                {shortDateTimeLabel(row.submittedAt)}
                <br />
                {score(row)}
              </span>
            </th>
            <td className={wideCell}>{row.schoolName}</td>
            <td className={wideCell}>{shortDateTimeLabel(row.submittedAt)}</td>
            <td className={`${wideCell} whitespace-nowrap`}>{score(row)}</td>
            <td className={`${cell} whitespace-nowrap`}>
              <StatusBadge status={row.status} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
