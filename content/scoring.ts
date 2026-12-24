/**
 * What reviewers score, each from 1 to 5. Sample criteria until the organizers write the rubric
 * (DA-8). None of them reward past experience, so first-time hackers aren't at a disadvantage.
 * Saved scores are stored under each `id`, so keep those the same once real reviews have started.
 */
export const LOWEST_SCORE = 1;
export const HIGHEST_SCORE = 5;

export const criteria = [
  {
    id: "motivation",
    label: "Motivation",
    low: "Doesn’t say why they want to come.",
    high: "Gives a clear reason of their own.",
  },
  {
    id: "curiosity",
    label: "Curiosity",
    low: "Doesn’t mention anything they want to learn or try.",
    high: "Names something new they want to learn, and why.",
  },
  {
    id: "effort",
    label: "Care in their project",
    low: "Names a project without describing it.",
    high: "Explains what they did, what was hard and what they learned.",
  },
];
