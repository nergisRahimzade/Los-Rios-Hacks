import { event } from "./event";

export type FaqGroup = {
  name: string;
  questions: { question: string; answer: string }[];
};

/** Draft questions and answers, waiting for organizer approval. */
export const faqGroups: FaqGroup[] = [
  {
    name: "General",
    questions: [
      {
        question: "What is a hackathon?",
        answer:
          "It’s a weekend where small teams design and build a project from scratch, then show it to judges. You’ll meet people, learn new tools and leave with something you made.",
      },
      {
        question: "When is Los Rios Hacks?",
        answer: `${event.dateLabel}. The schedule on this page has the details for each day.`,
      },
      {
        question: "Where is it?",
        answer: "We’ll announce the location here once it’s confirmed.",
      },
      {
        question: "How much does it cost?",
        answer: "We’re still working out the details and will post them here.",
      },
    ],
  },
  {
    name: "Applying",
    questions: [
      {
        question: "Who can apply?",
        answer:
          "College students and recent graduates, up to two years out, who are 18 or older.",
      },
      {
        question: "What if I’ve never been to a hackathon?",
        answer:
          "Come anyway! You don’t need experience, and mentors will be there to help you get started.",
      },
      {
        question: "Do I need a team?",
        answer: "No. You can apply on your own and find teammates at the event.",
      },
      {
        question: "When will I hear back?",
        answer:
          "We’ll post the application dates here soon. After you apply, you can check your status in the hacker portal.",
      },
    ],
  },
  {
    name: "At the event",
    questions: [
      {
        question: "What should I bring?",
        answer: "A laptop, its charger and a photo ID. We’ll share a full packing list before the event.",
      },
      {
        question: "What can I build?",
        answer:
          "Anything that fits one of the tracks, such as a website, an app, a game or a gadget. Start the project at the event, not before.",
      },
      {
        question: "What can I win?",
        answer: "Each track has its own prize. We’ll announce them soon.",
      },
    ],
  },
];
