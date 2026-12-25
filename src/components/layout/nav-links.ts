/** Links that scroll to a section of the home page. The ids match src/app/page.tsx. */
export const sectionLinks = [
  { id: "about", label: "About" },
  { id: "tracks", label: "Tracks" },
  { id: "get-involved", label: "Get involved" },
  { id: "faq", label: "FAQ" },
  { id: "schedule", label: "Schedule" },
  { id: "organizers", label: "Organizers" },
];

/** Links that open their own page. */
const pageLinks = [
  { href: "/sponsor", label: "Sponsor us" },
  { href: "/apply", label: "Apply" },
];

/** The whole menu, in the order it floats down the river. */
export const menuLinks = [
  ...sectionLinks.map(({ id, label }) => ({ href: `/#${id}`, label })),
  ...pageLinks,
];
