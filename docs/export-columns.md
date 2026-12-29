# Export columns and totals (DA-11)

**Status: defined, waiting for organizer approval.** The code is `src/lib/admin/export.ts`; change the columns there.

Admins download both files from the admin page, under the search and filters. Each follows what the list shows at that moment, with every page at once (BE-12). For example, filter by **Accepted** first to get the shirt and food counts for the event.

## The list (`Download list (CSV)`)

One row per submitted application, in the list's order. Drafts are never included.

| Columns | Notes |
|---|---|
| Application ID | |
| Status | Submitted, In review, Accepted, Waitlisted or Rejected |
| Applicant can see the decision | Yes once released, No before. Empty without a decision |
| Average score | 1.0 to 5.0, empty when not scored |
| Submitted (Sacramento time) | Like `2027-03-02 14:05` |
| Every application question, in form order | Choices show their labels ("2 or 3", not "2-3"). Several choices are joined with commas |
| Resume | Yes or No. The file itself stays in private storage |

**Left out:** gender and race or ethnicity. Organizers don't need them per person, and a shared spreadsheet shouldn't tie them to names (DA-9).

**Included although hidden while scoring:** dietary needs, accessibility needs and emergency contact. Organizers need them to run the event, and the file is for admins only. Treat it as private: don't email it or upload it outside the team's drive, and delete copies after the event (DA-10).

## Totals (`Download totals (CSV)`)

Three columns: Group, Value, Count.

| Group | Values |
|---|---|
| All | Applications |
| Status | Every status, even at 0 |
| School | Each school, most applicants first. "Other" schools show the name the applicant typed |
| Shirt size | Every size, even at 0 |
| Dietary need | Every option, even at 0. Someone with two needs counts in both |

## Safety
- Only admins can download. The server checks on every request.
- A cell starting with `=`, `+`, `-` or `@` gets a `'` in front, so a spreadsheet shows it as text instead of running it as a formula.
- The file opens with accents intact in Excel, Numbers and Google Sheets.
