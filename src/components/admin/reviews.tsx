import { criteria } from "../../../content/scoring";
import { averageScore, scoreLabel } from "@/lib/admin/score";
import type { Review } from "@/lib/admin/types";
import { shortDateTimeLabel } from "@/lib/sacramento-time";

/** What each reviewer gave. */
export function Reviews({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) return <p>No one has scored this yet.</p>;
  return (
    <ul className="flex flex-col gap-3">
      {reviews.map((review) => (
        <li key={review.reviewer} className="rounded-xl border-2 border-night/20 px-4 py-2">
          <p className="font-semibold">
            {review.reviewer}: {scoreLabel(averageScore([review]))}
          </p>
          <p className="text-base">
            {criteria
              .filter(({ id }) => id in review.scores)
              .map(({ id, label }) => `${label} ${review.scores[id]}`)
              .join(", ")}
          </p>
          <p className="text-base">{shortDateTimeLabel(review.savedAt)}</p>
        </li>
      ))}
    </ul>
  );
}
