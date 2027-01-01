export type Stat = {
  /** Up to four characters fit well, such as "300+" or "$20k". */
  value: string;
  label: string;
};

/**
 * The numbers on the hawk's wing. The hero places up to four, one for each spot on the wing
 * (src/lib/flyover/flyover.ts), so hackers and projects can come back once there are real counts.
 */
export const stats: Stat[] = [
  { value: "$5K+", label: "in prizes" },
  { value: "24", label: "hours" },
];
