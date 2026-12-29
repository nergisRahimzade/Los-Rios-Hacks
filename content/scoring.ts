/**
 * What reviewers score, each from 1 to 5 (DA-8). Draft, waiting for organizer approval: the full
 * rubric with examples is docs/scoring-rubric.md. None of the criteria reward past experience,
 * grammar or a technical project, so first-time hackers aren't at a disadvantage.
 *
 * Saved scores are stored under each `id`, so keep those the same once real reviews have started.
 */
export const LOWEST_SCORE = 1;
export const HIGHEST_SCORE = 5;

export type Criterion = {
  id: string;
  label: string;
  /** The answer the reviewer reads for this one. */
  reads: string;
  low: string;
  middle: string;
  high: string;
  /** A made-up answer that would score 5, so reviewers score alike. */
  example: string;
};

export const criteria: Criterion[] = [
  {
    id: "motivation",
    label: "Motivation",
    reads: "Why do you want to attend?",
    low: "No reason, or only a general one, like “it sounds fun”.",
    middle: "A real reason, but it could be anyone’s.",
    high: "A clear reason of their own, tied to their goals or what they care about.",
    example:
      "“My mom runs a food truck and still takes orders by text. I want to build a simple ordering page with a team and see if I can finish something in a weekend.”",
  },
  {
    id: "curiosity",
    label: "Curiosity",
    reads: "Why do you want to attend?",
    low: "Nothing they want to learn or try.",
    middle: "Names a topic, like “AI” or “web design”, without saying why.",
    high: "Names something new they want to learn or try, and why it interests them.",
    example:
      "“I’ve only used Python in class. I want to try making something people can open on their phone, because that’s where everyone I know actually is.”",
  },
  {
    id: "effort",
    label: "Care in their project",
    reads: "Describe a project you are proud of.",
    low: "Names a project without describing it.",
    middle: "Says what they made, but not how or what they learned.",
    high: "Explains what they did, what was hard and what they learned. Any project counts.",
    example:
      "“I rebuilt my grandpa’s old bike. The gears kept slipping, so I watched videos, took the derailleur apart twice and finally learned to adjust it. Now I fix my friends’ bikes too.”",
  },
];
