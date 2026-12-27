# Application questions (DA-1)

**Status: final draft, waiting for organizer approval.** This is every question the form asks today, taken from `src/lib/validation/application-questions.ts`, the file the form and the API both use (DA-4). When organizers approve it, change "waiting for organizer approval" here and in that file's top comment to "approved on <date> by <name>".

To change a question, edit that file: the form, the server's checks and the review page all follow. Keep each question's `id` and option `value` the same once real hackers have started applying, because saved drafts use them.

**Limits:** every short text answer is up to 200 characters. Long answers show their limit below.
**Sensitive:** hidden from reviewers while they score (DA-9), and shown only in the organizer export (DA-11).

## About you
| Question | Required | Type | Notes |
|---|---|---|---|
| First name | Yes | Text | |
| Last name | Yes | Text | |
| Email | Yes | Email | Starts as the account's email |
| Phone | Yes | Phone | 10 to 15 digits |
| I am 18 or older | Yes | Checkbox | Eligibility (BE-6) |

## Education
| Question | Required | Type | Notes |
|---|---|---|---|
| Are you a student or a recent graduate? | Yes | Choice | Current student, or recent graduate (April 2025 or later) |
| School | Yes | Choice | The Los Rios colleges, Sacramento State, Sierra College, UC Davis, Other |
| School name | If "Other" | Text | |
| Level of study | Yes | Choice | Community or two-year college, four-year undergraduate, graduate school, Other |
| Describe your level of study | If "Other" | Text | |
| Graduation month and year | Yes | Choice | 2025 to 2035. Recent graduates must have graduated in April 2025 or later (BE-6) |
| Major | Yes | Text | |

## Experience
| Question | Required | Type | Notes |
|---|---|---|---|
| How many hackathons have you attended? | Yes | Choice | None yet, 1, 2 or 3, 4 or more |
| Technical background | Yes | Choice | New to coding, learning, built projects, internship or work |
| Why do you want to attend? | Yes | Long answer, 900 characters | Scored |
| Describe a project you are proud of. | Yes | Long answer, 900 characters | Scored |

## Event details
| Question | Required | Type | Notes |
|---|---|---|---|
| Shirt size | Yes | Choice | XS to 3XL |
| Dietary restrictions | Yes | Several choices | None, vegetarian, vegan, halal, kosher, gluten-free, dairy-free, nut allergy, Other. **Sensitive** |
| Other dietary restrictions | If "Other" | Text | **Sensitive** |
| Accessibility needs | No | Long answer, 500 characters | **Sensitive** |
| Where are you traveling from? | No | Text | |

## Emergency contact
| Question | Required | Type | Notes |
|---|---|---|---|
| Name | Yes | Text | **Sensitive** |
| Phone | Yes | Phone | **Sensitive** |
| Relationship to you | Yes | Text | **Sensitive** |

## Optional extras
| Question | Required | Type | Notes |
|---|---|---|---|
| Resume | No | PDF, up to 5 MB | BE-7 |
| GitHub or portfolio | No | Web address | |
| LinkedIn | No | Web address | |
| Discord username | No | Text | |
| Gender | No | Choice, with "Prefer not to say" | **Sensitive** |
| Race or ethnicity | No | Several choices, with "Prefer not to say" | **Sensitive** |

## Agreements
| Question | Required | Type | Notes |
|---|---|---|---|
| I agree to the code of conduct | Yes | Checkbox | Needs a code of conduct page or link before launch |
| I have read the privacy notice | Yes | Checkbox | Needs the notice from DA-10 |
| My answers are accurate | Yes | Checkbox | |
| Share my resume with sponsors | No | Checkbox | Only asked when a resume was uploaded |

## Changes from the task plan's draft
- Added "Other" with its own text box for school and level of study, and "School name" for colleges not on the list.
- Split graduation into month and year, so the server can check the April 2025 cutoff.
- Added accessibility needs (optional, sensitive) and kept "Where are you traveling from?" optional.
- "Share my resume with sponsors" is only asked when a resume was uploaded.

## For organizers to decide
- Is April 24, 2025 the right cutoff for recent graduates? (The form uses April 2025.)
- Is this a Major League Hacking event? If so, its required agreements must be added.
- Where is the code of conduct? The checkbox needs a link.
