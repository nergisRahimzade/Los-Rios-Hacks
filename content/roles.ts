export type Role = {
  id: "mentor" | "judge" | "volunteer" | "sponsor";
  description: string;
  /** Label of the prompt's last question. */
  question: string;
};

/** Draft copy, waiting for organizer approval. */
export const roles: Role[] = [
  {
    id: "mentor",
    description:
      "Help teams get unstuck. Talk through their ideas, share what you know and point them to the right tools.",
    question: "What could you help teams with?",
  },
  {
    id: "judge",
    description:
      "See the finished projects, meet the teams behind them and help choose the winners.",
    question: "What’s your background?",
  },
  {
    id: "volunteer",
    description:
      "Keep the weekend running, from check-in and meals to helping hackers find their way.",
    question: "When are you free that weekend?",
  },
  {
    id: "sponsor",
    description:
      "Support student builders with funding, prizes, food or a workshop, and meet them in person.",
    question: "How would you like to support the event?",
  },
];
