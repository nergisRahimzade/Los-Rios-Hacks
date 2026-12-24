export type Track = {
  /** Keep it short, since it has to fit on a feather. */
  name: string;
  description: string;
  prize: string;
};

/** Sample tracks. The organizers haven't chosen the real ones or their prizes yet. */
export const tracks: Track[] = [
  {
    name: "River & Climate",
    description:
      "Build something that helps people care for our rivers, air or land, or prepare for floods, fires and heat.",
    prize: "Prize coming soon",
  },
  {
    name: "Campus Life",
    description:
      "Make college easier, from finding classes and rides to meeting people and staying on budget.",
    prize: "Prize coming soon",
  },
  {
    name: "Health & Care",
    description:
      "Support people’s physical or mental health, or the friends and family who look after them.",
    prize: "Prize coming soon",
  },
  {
    name: "Learning",
    description:
      "Help people learn or teach something, in a classroom, at home or on their own.",
    prize: "Prize coming soon",
  },
  {
    name: "Arts & Games",
    description:
      "Make something fun, beautiful or strange, such as a game, a music tool or interactive art.",
    prize: "Prize coming soon",
  },
  {
    name: "First Flight",
    description:
      "For teams where everyone is at their first hackathon. Any idea counts.",
    prize: "Prize coming soon",
  },
];
