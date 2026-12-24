# Los Rios Hacks website

The website for our hackathon on **April 24–25, 2027**. It is for college students and recent graduates (up to 2 years out) who are 18 or older.

It has:

- a one-page home site
- a Sponsor us page
- a hacker application, saved as a draft until it is submitted
- a hacker portal that shows the hacker's application status
- an admin-only review page

The 2-week task plan lists all 47 tasks: 20 frontend (FE), 15 backend (BE) and 12 data (DA). The task IDs below come from that plan.

## Pages

| Page | Route | Who can open it | What it holds |
|---|---|---|---|
| Home | `/` | Everyone | General info, Tracks, Get involved, FAQ, Schedule, Organizers |
| Sponsor us | `/sponsor` | Everyone | Why sponsor, tiers, sponsorship packet, contact |
| Apply | `/apply` | Signed-in hackers | Multi-step application, saved as a draft until submitted |
| Hacker portal | `/portal` | Signed-in hackers | Their own application and its status |
| Admin | `/admin` | Admins only | Every submitted application, filters, scores, decisions |

**Navbar:** About, Tracks, Get involved, FAQ, Schedule and Organizers scroll to their section on the home page, and they also work from other pages (for example `/#schedule`). Sponsor us and Apply open separate pages.

## Tech stack

| Part | Tool |
|---|---|
| Pages and API | [Next.js](https://nextjs.org) (App Router). Pages and API live in one project with one deploy |
| Database, sign-in, file storage | [Supabase](https://supabase.com) (Postgres, Auth with email and Google, Storage) |
| Email | [Resend](https://resend.com). The free plan allows 100 emails a day |

## Folder structure

```
.
├── assets/fonts/             # Font for the link preview picture (FE-19)
├── content/                  # Home page content files: tracks, FAQ, schedule, organizers, sponsors (DA-5, DA-6)
├── docs/                     # Design documents agreed between the teams
│   ├── api-contract.md       #   Endpoints, inputs, outputs, errors (BE-2)
│   ├── application-questions.md  # Approved question list (DA-1)
│   ├── schema.md             #   Database tables (DA-2)
│   ├── scoring-rubric.md     #   Reviewer criteria (DA-8)
│   ├── privacy-notice.md     #   What we collect and when we delete it (DA-10)
│   └── export-columns.md     #   CSV columns and totals (DA-11)
├── public/
│   ├── docs/                 # Sponsorship packet PDF (FE-10)
│   └── images/
│       ├── organizers/       # Organizer photos (FE-9)
│       └── sponsors/         # Sponsor logos (FE-6)
├── src/
│   ├── app/                  # Next.js routes: one folder = one URL
│   │   ├── page.tsx          #   Home page "/" (FE-4 to FE-9), created in FE-1
│   │   ├── sponsor/          #   "/sponsor" (FE-10)
│   │   ├── apply/            #   "/apply" (FE-12, FE-13)
│   │   ├── portal/           #   "/portal" (FE-14)
│   │   ├── admin/            #   "/admin" list (FE-15) and decisions (FE-17)
│   │   │   └── applications/ #     "/admin/applications/[id]" detail (FE-16)
│   │   ├── (auth)/           #   Sign-in screens (FE-11). The brackets keep "(auth)" out of the URL
│   │   │   ├── sign-in/
│   │   │   ├── sign-up/
│   │   │   ├── verify-email/
│   │   │   └── reset-password/
│   │   ├── auth/callback/    #   Return point after Google sign-in and email links (BE-3)
│   │   └── api/              #   Route handlers: the backend (BE-2)
│   │       ├── application/  #     Save and load the draft (BE-5)
│   │       │   └── submit/   #     Submit the application (BE-6)
│   │       ├── resume/       #     Resume upload and expiring links (BE-7)
│   │       └── admin/        #     Every handler here checks the admin role on the server (BE-4)
│   │           ├── applications/  # List, scores, notes, status (BE-9, BE-10)
│   │           ├── release/  #       Release decisions (BE-11)
│   │           └── export/   #       CSV export (BE-12)
│   ├── components/
│   │   ├── ui/               # Shared components: buttons, inputs, selects, cards, dialogs, status badges (FE-2)
│   │   ├── layout/           # Navbar and footer (FE-3, FE-9)
│   │   ├── home/             # Home page sections (FE-4 to FE-9)
│   │   ├── sponsor/          # Sponsor us sections (FE-10)
│   │   ├── apply/            # Form steps, resume upload, review step (FE-12, FE-13)
│   │   ├── portal/           # Status tracker (FE-14)
│   │   └── admin/            # Table, filters, detail view, decision controls (FE-15 to FE-17)
│   ├── lib/
│   │   ├── supabase/         # Supabase clients for the browser and the server (BE-1)
│   │   ├── auth/             # Session and role checks (BE-3, BE-4)
│   │   ├── email/            # Resend sender (BE-8)
│   │   │   └── templates/    #   Confirmation and decision emails
│   │   ├── validation/       # One rules file used by both the form and the API, plus option lists (DA-4)
│   │   └── rate-limit/       # Request limits for sign-up, sign-in, submit and upload (BE-13)
│   └── types/                # Shared TypeScript types
├── supabase/
│   ├── migrations/           # SQL that builds the schema from scratch with one command (DA-3)
│   └── seed/                 # 100 fake applications for testing (DA-7)
└── tests/
    └── permissions/          # Tests that hackers cannot open others' data or unreleased decisions (BE-14)
```

The empty folders hold a `.gitkeep` file so that Git tracks them. Delete it once a folder has real files.

## Application statuses

| Status | Admins see | Hackers see | Who moves it |
|---|---|---|---|
| Draft | Count only | Draft, with days left | Hacker |
| Submitted | Submitted | Received | Hacker, on submit |
| In review | In review | In review | Admin, on first score |
| Accepted, Waitlisted or Rejected | The decision | In review until release, then the decision | Admin |

## Security rules

- A hacker can read only their own application and resume.
- The server checks for the admin role on **every** admin request. Hiding the admin link is not enough.
- The Supabase secret key is used only on the server and never reaches the browser.
- Resumes are private PDFs with a size limit, opened through links that expire.
- Sensitive answers (demographics, dietary, emergency contact) are hidden while scoring (DA-9).

## Timeline

Days are calendar days counted from the start date. Each phase ends with a check before the next one starts.

| Phase | Days | Check at the end |
|---|---|---|
| Agree and set up | 1–3 | Questions, schema and API agreed |
| Build | 4–7 | Home page built, submit API works |
| Connect | 8–11 | Apply to decision works end to end |
| Test and launch | 12–14 | Site is live and applications open |

**If we fall behind, cut in this order:** the countdown (part of FE-4), CSV export (BE-12), deciding many applications at once (part of FE-17). **Never cut** permission tests (BE-14) or backups (BE-15).

## Getting started

Requires Node.js 20.9 or later.

```bash
npm install      # install dependencies
npm run dev      # start the site at http://localhost:3000
npm run build    # build for production
npm run lint     # check the code with ESLint
```

Still to add as the tasks land:

- Which environment variables to copy into `.env.local`: Supabase URL and keys, Resend API key (BE-1)
- How to build the database (`supabase/migrations`) and load test data (`supabase/seed`) (DA-3, DA-7)
- How to run the tests (BE-14)

## Environments

| Environment | Deploys from | Used for |
|---|---|---|
| Test | Every merge to `main` | Preview and testing |
| Production | To be set in BE-15 | The live site |
