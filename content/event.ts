/** Event facts for the home page. Edit these and the hero updates itself. */
export const event = {
  name: "Los Rios Hacks 2027",
  startDate: "2027-04-24",
  endDate: "2027-04-25",
  dateLabel: "April 24–25, 2027",
  /** Placeholder until the organizers confirm the host college. */
  school: "Los Rios Community Colleges",
  /**
   * First and last day to apply, like "2027-03-27". The last day is open until midnight,
   * Sacramento time. While they're null, applications are open and the site says the date is
   * coming soon.
   */
  applicationsOpen: null as string | null,
  applicationsClose: "2027-03-31" as string | null,
  /** Draft copy, waiting for organizer approval. */
  about: [
    "Los Rios Hacks is a weekend hackathon where students come together to design and build a project from scratch.",
    "It’s open to college students and recent graduates, up to two years out, who are 18 or older. Come with a team or an idea, or just bring your curiosity.",
  ],
};
