import type { StaticImageData } from "next/image";
import alexLal from "../public/images/organizers/alex-lal.png";
import cobyReyes from "../public/images/organizers/coby-reyes.png";
import nathanRivera from "../public/images/organizers/nathan-rivera.png";
import nergizRahimzade from "../public/images/organizers/nergiz-rahimzade.png";
import shelbySolana from "../public/images/organizers/shelby-solana.png";

/** The sites that have a logo in src/components/home/site-logo.tsx */
export type LinkedSite = "LinkedIn" | "GitHub" | "Discord" | "Instagram";

export type Organizer = {
  name: string;
  role: string;
  /**
   * The person as a pixel art trainer: a PNG with three frames of 72 by 84 pixels next to each other, each pixel drawn
   * 8 times larger. The frames are resting, breathing, and a quick blink or chuckle. It's shown instead of the photo.
   */
  sprite?: StaticImageData;
  /**
   * Null shows a drawing. To add a photo, put it in public/images/organizers and import it:
   * import alex from "../public/images/organizers/alex.jpg";
   * Somebody cut out of their background, in a PNG, stands up over the top of the card.
   */
  photo: StaticImageData | null;
  /** Such as { site: "LinkedIn", url: "https://…" }. Each one shows its site's logo. Can be empty. */
  links: { site: LinkedSite; url: string }[];
};

const sampleLinks: Organizer["links"] = [
  { site: "LinkedIn", url: "https://example.com" },
  { site: "GitHub", url: "https://example.com" },
  { site: "Discord", url: "https://example.com" },
];

/** The numbered organizers are samples. Replace them with the real team. */
export const organizers: Organizer[] = [
  {
    name: "Alex Lal",
    role: "Logistics Director",
    sprite: alexLal,
    photo: null,
    links: [
      { site: "LinkedIn", url: "https://www.linkedin.com/in/alex-lal-644723346" },
      { site: "GitHub", url: "https://github.com/BreezyAGD" },
      { site: "Discord", url: "https://discord.com/users/365998565824266241" },
    ],
  },
  { name: "Organizer 2", role: "Director", photo: null, links: sampleLinks },
  {
    name: "Nergiz Rahimzade",
    role: "Tech, Sponsorship & Outreach Director",
    sprite: nergizRahimzade,
    photo: null,
    links: [
      { site: "LinkedIn", url: "https://www.linkedin.com/in/nergiz-rahimzade-183967337/" },
      { site: "GitHub", url: "https://github.com/nergisRahimzade" },
      { site: "Discord", url: "https://discord.com/users/1471414551793893397" },
    ],
  },
  {
    name: "Coby Reyes",
    role: "Design Director",
    sprite: cobyReyes,
    photo: null,
    links: [
      { site: "LinkedIn", url: "https://www.linkedin.com/in/coby-reyes-198659413" },
      { site: "GitHub", url: "https://github.com/cobyrays" },
      { site: "Discord", url: "https://discord.com/users/854144427248582697" },
    ],
  },
  {
    name: "Nathan Rivera",
    role: "Tech Director",
    sprite: nathanRivera,
    photo: null,
    links: [
      { site: "LinkedIn", url: "https://www.linkedin.com/in/nathan-rivera-a5b1402b1/" },
      { site: "GitHub", url: "https://github.com/NathanRivera1" },
      { site: "Discord", url: "https://discord.com/users/459026909280600086" },
    ],
  },
  {
    name: "Shelby Solana",
    role: "Marketing Director",
    sprite: shelbySolana,
    photo: null,
    links: [
      { site: "LinkedIn", url: "https://www.linkedin.com/in/shelbyfaithsolana" },
      { site: "GitHub", url: "https://github.com/shellbeeee" },
      { site: "Instagram", url: "https://www.instagram.com/shelbsol/" },
    ],
  },
];
