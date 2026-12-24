export type Sponsor = {
  name: string;
  url: string;
  /** Path to a file in public/images/sponsors, such as "/images/sponsors/acme.svg". Null shows the name. */
  logo: string | null;
};

export type SponsorTier = { name: string; sponsors: Sponsor[] };

const sample = (name: string): Sponsor => ({ name, url: "https://example.com", logo: null });

/** Sample sponsors, largest tier first. Replace them with the confirmed ones. Empty tiers are hidden. */
export const sponsorTiers: SponsorTier[] = [
  { name: "Gold", sponsors: [sample("Sponsor 1"), sample("Sponsor 2")] },
  {
    name: "Silver",
    sponsors: [sample("Sponsor 3"), sample("Sponsor 4"), sample("Sponsor 5")],
  },
  {
    name: "Bronze",
    sponsors: [
      sample("Sponsor 6"),
      sample("Sponsor 7"),
      sample("Sponsor 8"),
      sample("Sponsor 9"),
    ],
  },
];
