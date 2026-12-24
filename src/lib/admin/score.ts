import { criteria, HIGHEST_SCORE } from "../../../content/scoring";
import type { Review } from "./types";

const average = (numbers: number[]) =>
  numbers.length === 0 ? null : numbers.reduce((sum, number) => sum + number, 0) / numbers.length;

/** A review's scores for today's criteria. The rubric can change after someone has scored. */
export const currentScores = ({ scores }: Pick<Review, "scores">) =>
  criteria.flatMap(({ id, label }) => (id in scores ? [{ label, score: scores[id] }] : []));

/** Every reviewer counts the same. Null when there are no scores for today's criteria. */
export const averageScore = (reviews: Pick<Review, "scores">[]) =>
  average(
    reviews
      .map((review) => average(currentScores(review).map(({ score }) => score)))
      .filter((score) => score !== null),
  );

export const scoreLabel = (score: number | null) =>
  score === null ? "Not scored" : `${score.toFixed(1)} of ${HIGHEST_SCORE}`;
