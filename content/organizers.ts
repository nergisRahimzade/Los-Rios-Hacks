import type { StaticImageData } from "next/image";

export type Organizer = {
  name: string;
  role: string;
  /**
   * Null shows a drawing. To add a photo, put it in public/images/organizers and import it:
   * import alex from "../public/images/organizers/alex.jpg";
   */
  photo: StaticImageData | null;
  /** Such as { label: "LinkedIn", url: "https://…" }. Can be empty. */
  links: { label: string; url: string }[];
};

const sampleLinks = [
  { label: "LinkedIn", url: "https://example.com" },
  { label: "Instagram", url: "https://example.com" },
];

/** Sample organizers. Replace them with the real team. */
export const organizers: Organizer[] = [
  { name: "Organizer 1", role: "Director", photo: null, links: sampleLinks },
  { name: "Organizer 2", role: "Logistics", photo: null, links: sampleLinks },
  { name: "Organizer 3", role: "Sponsorship", photo: null, links: sampleLinks },
  { name: "Organizer 4", role: "Design", photo: null, links: sampleLinks },
  { name: "Organizer 5", role: "Website", photo: null, links: sampleLinks },
  { name: "Organizer 6", role: "Outreach", photo: null, links: [] },
];
