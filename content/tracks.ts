import type { IconName } from "@/lib/falcon/icons";

export type Track = {
  /** Keep it short, since it has to fit on one line of the box. */
  name: string;
  /** The picture on its feather, from src/lib/falcon/icons.ts */
  icon: IconName;
  description: string;
  /** Not on the page yet, since none are known. */
  prize: string;
};

/** Sample tracks, one for each of the falcon's six feathers. The organizers haven't chosen the real ones or their prizes yet. */
export const tracks: Track[] = [
  {
    name: "River & Climate",
    icon: "river",
    description:
      "Build something that helps people care for our rivers, air or land, or prepare for floods, fires and heat.",
    prize: "Prize coming soon",
  },
  {
    name: "Campus Life",
    icon: "campus",
    description:
      "Make college easier, from finding classes and rides to meeting people and staying on budget.",
    prize: "Prize coming soon",
  },
  {
    name: "Health & Care",
    icon: "heart",
    description:
      "Support people’s physical or mental health, or the friends and family who look after them.",
    prize: "Prize coming soon",
  },
  {
    name: "Learning",
    icon: "book",
    description:
      "Help people learn or teach something, in a classroom, at home or on their own.",
    prize: "Prize coming soon",
  },
  {
    name: "Arts & Games",
    icon: "game",
    description:
      "Make something fun, beautiful or strange, such as a game, a music tool or interactive art.",
    prize: "Prize coming soon",
  },
  {
    name: "First Flight",
    icon: "plane",
    description:
      "For teams where everyone is at their first hackathon. Any idea counts.",
    prize: "Prize coming soon",
  },
];
