export type Stat = {
  /** Up to four characters fit well, such as "300+" or "$20k". */
  value: string;
  label: string;
};

/** The numbers on the hawk's wing. Placeholders until the organizers have the real ones. */
export const stats: [Stat, Stat, Stat, Stat] = [
  { value: "00+", label: "hackers" },
  { value: "$5K+", label: "in prizes" },
  { value: "00+", label: "projects" },
  { value: "24", label: "hours" },
];
