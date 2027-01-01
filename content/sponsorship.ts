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

/** From the sponsorship package (public/docs/sponsorship-packet.pdf). Change both together, and the pictures of its pages. */
export const sponsorReasons = [
  {
    title: "Get product feedback",
    description: "Watch students use your product for the first time and hear where they get stuck.",
    goodFor: "startups before or just after launch",
  },
  {
    title: "Meet future hires",
    description: "See how people build, explain and work in a team, then talk to the ones you like.",
    goodFor: "companies hiring interns or junior roles",
  },
  {
    title: "Reach new users",
    description: "Put your API, tool or brand in students’ hands while they build something real.",
    goodFor: "developer tools and local brands",
  },
];

/** Highest tier first. */
export const sponsorshipTiers = [
  { name: "Gold", price: "$4,000" },
  { name: "Silver", price: "$1,500" },
  { name: "Bronze", price: "$500" },
] as const satisfies SponsorshipTier[];

export const benefits: Benefit[] = [
  { name: "Logo on website and event slides", tiers: { Gold: "Large", Silver: "Medium", Bronze: "Small" } },
  { name: "Thank-you on social media", tiers: { Gold: true, Silver: true, Bronze: true } },
  { name: "Your swag handed to hackers", tiers: { Gold: true, Silver: true, Bronze: true } },
  { name: "Mentors from your team", tiers: { Gold: true, Silver: true, Bronze: true } },
  { name: "Table on Saturday", tiers: { Gold: "First choice of spot", Silver: true, Bronze: false } },
  { name: "Startup packages", tiers: { Gold: "Both", Silver: "One", Bronze: false } },
  { name: "Workshop or demo", tiers: { Gold: "45 minutes", Silver: "30 minutes", Bronze: false } },
  { name: "Challenge named after you*", tiers: { Gold: true, Silver: true, Bronze: false } },
  { name: "Seat on the judging panel", tiers: { Gold: true, Silver: false, Bronze: false } },
  { name: "Time to speak at the opening", tiers: { Gold: "5 minutes", Silver: false, Bronze: false } },
  { name: "Report after the event", tiers: { Gold: "Full, plus a call", Silver: "Full", Bronze: "One page" } },
];

/** Shown under the table. */
export const tierNote = "*You supply the prize. There is one Gold spot. Need a different mix? We can adjust any tier.";

/** For companies with fewer than 50 people. Each package page in the packet has the details. */
export const startupPackages = [
  { name: "User Testing Sprint", price: "$750", summary: "A 45-minute session with up to 10 student testers, and a written summary within 7 days." },
  { name: "Hiring Pass", price: "$750", summary: "Your open roles sent to hackers, a table on Saturday and a résumé book from students who opt in." },
];
export const startupBundle = "Both for $1,250";

export const packetPath = "/docs/sponsorship-packet.pdf";
/** Pictures of the packet's four pages. They stay about 560 pixels wide. */
export const packetPages = [1, 2, 3, 4].map((page) => `/images/packet/page-${page}.webp`);
