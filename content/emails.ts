/**
 * Next steps in the "You're in!" email. A line is left out while its value is null, so nothing
 * unconfirmed is ever sent. The rest of the wording comes from content/portal.ts.
 */
export const acceptedNextSteps = {
  /** TODO(organizers): last day to confirm a spot, written out, like "March 27, 2027". */
  confirmBy: null as string | null,
  /** TODO(organizers): the Discord invite, in full. Link shorteners look like spam. */
  discordUrl: null as string | null,
};
