import { HIGHEST_SCORE } from "../../../content/scoring";
import type { Review } from "./types";

const average = (numbers: number[]) =>
  numbers.reduce((sum, number) => sum + number, 0) / numbers.length;

/** Every reviewer counts the same. Null when no one has scored yet. */
export const averageScore = (reviews: Pick<Review, "scores">[]) =>
  reviews.length === 0 ? null : average(reviews.map(({ scores }) => average(Object.values(scores))));

export const scoreLabel = (score: number | null) =>
  score === null ? "Not scored" : `${score.toFixed(1)} of ${HIGHEST_SCORE}`;
