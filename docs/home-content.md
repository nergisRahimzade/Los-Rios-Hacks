# Home page content (DA-6)

**Status: waiting for the real content.** The format is ready (DA-5): each section reads one file in `content/`, and the page updates itself when the file changes. Everything below is still a sample or a draft until organizers send and approve the real version.

Send each item in the shape shown, and it can be dropped straight into its file.

| Section | File | Now | What to send |
|---|---|---|---|
| Host college | `content/event.ts` → `school` | Placeholder "Los Rios Community Colleges" | The college name to show in the hero |
| Application dates | `content/event.ts` → `applicationsOpen`, `applicationsClose` | Not set, so applications are always open | First and last day, like `2027-02-01` and `2027-03-27` (BE-6, BE-15) |
| About text | `content/event.ts` → `about` | Draft | Approval, or new paragraphs |
| Numbers on the hawk | `content/stats.ts` | Placeholders (00+, $00k) | Four short numbers with labels, up to 4 characters each, like "300+ hackers" |
| Tracks | `content/tracks.ts` | 6 samples | For each: name (short, one line), one or two sentences, prize. Up to 6, one per feather |
| Schedule | `content/schedule.ts` | Sample | For each event: day, start time, end time (optional), title, room or building |
| FAQ | `content/faq.ts` | Draft | Approval of each group of questions and answers, or changes |
| Organizers | `content/organizers.ts`, photos in `public/images/organizers/` | "Organizer 1" to "Organizer 5" | For each person: name, role, square photo (at least 400 × 400 px, JPG or PNG), and any links (LinkedIn, GitHub, website) |
| Sponsors | `content/sponsors.ts`, logos in `public/images/sponsors/` | "Sponsor 1" to "Sponsor 9" | For each confirmed sponsor: name, tier, website, logo (SVG, or PNG with a clear background) |
| Social links | `content/contact.ts` → `socials` | All point to example.com | Instagram, LinkedIn and Discord addresses |
| Sponsorship page | `content/sponsorship.ts` | **Final**, from the sponsorship package | Nothing |

## Before launch
Search the `content/` folder for "Sample", "Draft", "Placeholder" and "example.com". None should be left, and every item above should be marked approved here, with the date.
