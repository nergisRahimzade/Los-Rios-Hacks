export type SponsorshipTier = {
  name: string;
  /** Such as "$1,000". Null shows "To be announced". */
  price: string | null;
};

type TierName = (typeof sponsorshipTiers)[number]["name"];

export type Benefit = {
  name: string;
  /** What each tier gets. Text shows as written. */
  tiers: Record<TierName, boolean | string>;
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
export const sponsorshipTiers = [
  { name: "Gold", price: null },
  { name: "Silver", price: null },
  { name: "Bronze", price: null },
] as const satisfies SponsorshipTier[];

export const benefits: Benefit[] = [
  { name: "Logo on the website", tiers: { Gold: "Large", Silver: "Medium", Bronze: "Small" } },
  { name: "Logo on printed materials", tiers: { Gold: "Large", Silver: "Medium", Bronze: "Small" } },
  { name: "Thank-you on social media", tiers: { Gold: true, Silver: true, Bronze: true } },
  { name: "Mentors and judges at the event", tiers: { Gold: true, Silver: true, Bronze: true } },
  { name: "Table at the event", tiers: { Gold: true, Silver: true, Bronze: false } },
  { name: "Workshop or demo", tiers: { Gold: true, Silver: true, Bronze: false } },
  { name: "Time to speak at the opening", tiers: { Gold: true, Silver: false, Bronze: false } },
  { name: "Your own prize", tiers: { Gold: true, Silver: false, Bronze: false } },
];

/** Draft packet in public/docs. Replace the file, or change this path, when the real one is ready. */
export const packetPath = "/docs/sponsorship-packet.pdf";
