export type SponsorshipTier = {
  name: string;
  /** Such as "$1,000". Null shows "To be announced". */
  price: string | null;
};

export type Benefit = {
  name: string;
  /** One value per tier, in the same order. Text shows as written. */
  values: (boolean | string)[];
};

/** Draft copy, waiting for organizer approval. */
export const sponsorReasons = [
  {
    title: "Meet students",
    description:
      "Spend a weekend with student builders from across the Los Rios colleges and beyond, and see how they work.",
  },
  {
    title: "Show your tools",
    description:
      "Run a workshop or a demo, and watch teams try what you make on a real project.",
  },
  {
    title: "Share what you know",
    description:
      "Mentor teams, judge projects and help someone finish their first hackathon.",
  },
  {
    title: "Support your community",
    description:
      "Help cover food, prizes and supplies, so students can focus on building.",
  },
];

/** Sample tiers and benefits, highest tier first. The organizers haven't set the real ones yet. */
export const sponsorshipTiers: SponsorshipTier[] = [
  { name: "Gold", price: null },
  { name: "Silver", price: null },
  { name: "Bronze", price: null },
];

export const benefits: Benefit[] = [
  { name: "Logo on the website", values: ["Large", "Medium", "Small"] },
  { name: "Logo on printed materials", values: ["Large", "Medium", "Small"] },
  { name: "Thank-you on social media", values: [true, true, true] },
  { name: "Mentors and judges at the event", values: [true, true, true] },
  { name: "Table at the event", values: [true, true, false] },
  { name: "Workshop or demo", values: [true, true, false] },
  { name: "Time to speak at the opening", values: [true, false, false] },
  { name: "Your own prize", values: [true, false, false] },
];

/** Draft packet in public/docs. Replace the file, or change this path, when the real one is ready. */
export const packetPath = "/docs/sponsorship-packet.pdf";
