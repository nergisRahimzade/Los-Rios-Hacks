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
| Sponsor us | `/sponsor` | Everyone | Why sponsor, tiers, sponsorship packet, contact, and the sponsor application at `/sponsor#apply` |
| Apply | `/apply` | Signed-in hackers | Multi-step application, saved as a draft until submitted |
| Hacker portal | `/hacker-portal` | Signed-in hackers | Their own application and its status |
| Admin | `/admin` | Admins only | Every submitted application, filters, scores, decisions |
| Admin: other roles | `/admin/sponsors`, `/admin/mentors`, `/admin/judges` | Admins only | Sponsor, mentor and judge applications, newest first |

**Navbar:** About, Tracks, Get involved, FAQ, Schedule and Organizers scroll to their section on the home page, and they also work from other pages (for example `/#schedule`). Sponsor us and Apply open separate pages. On the home page these links float on the upper river of the hero. Once that scrolls away, and on every other page, they float on a slim river at the top. Narrow screens show the word Menu, which opens the full list.

**Hawk scene:** The hero is a moment that stands still. While its rivers flow in, once per visit, the page can't be scrolled. One scroll down lets time go on: the hawk comes down the hero's river and frees each droplet it passes, and the camera follows it into the flight, which plays by itself for about seven seconds while the page waits. The hawk grazes the river with each wing, bursts out of the picture, and comes back to spread its wing with four stats on it. Scrolling up plays it backwards, and links, Escape and the scrollbar skip it. Visitors who ask for less motion see only the hero and the stats. `src/lib/hawk/` draws the hawk the way `src/lib/falcon/` draws the falcon, and `src/lib/flyover/` flies it. The stats in `content/stats.ts` are placeholders until the organizers have real numbers. `src/lib/flyover/route.ts` holds the path and the timing.

**Falcon scene:** Scrolling past About, the falcon shoots by. The view chases it, six feathers tear off, and the Tracks box opens. Each feather shows one track of `content/tracks.ts`. `scenes` in `src/lib/falcon/story.ts` sets when everything happens, and `.falcon-track` in `src/app/globals.css` how long it lasts.

**Meet the Organizers and the end of the river:** The names come from `content/organizers.ts`. Each photo goes in `public/images/organizers/`, and the page repaints it in its own four flat tones. Whoever has no photo gets a drawing. The names turn by themselves until somebody uses them. `src/lib/meadow/` runs the river and the four mascots, and `layout.ts` there says where each one lives. On the home page, the footer lies in the same water.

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
├── content/                  # Home page content files: tracks, FAQ, schedule, organizers, sponsors, the hawk's stats (DA-5, DA-6)
├── docs/                     # Design documents agreed between the teams
│   ├── api-contract.md       #   Endpoints, inputs, outputs, errors (BE-2)
│   ├── auth-setup.md         #   Supabase sign-in, Google and Resend settings (BE-3)
│   ├── email-setup.md        #   Resend domain, keys and the daily limit (BE-8)
│   ├── application-questions.md  # Approved question list (DA-1)
│   ├── schema.md             #   Database tables (DA-2)
│   ├── scoring-rubric.md     #   Reviewer criteria (DA-8)
│   ├── privacy-notice.md     #   What we collect and when we delete it (DA-10)
│   └── export-columns.md     #   CSV columns and totals (DA-11)
├── public/
│   ├── docs/                 # Sponsorship packet PDF (FE-10)
│   └── images/
│       ├── dawn/             # Scenery of the sponsor page, the portal, the application and sign-in
│       ├── hero/             # Scenery of the home page hero: wide for computers, tall for phones
│       ├── meadow/           # The end of the river, and the mascots' sprites
│       ├── organizers/       # Organizer photos (FE-9), and the drawings for whoever has none
│       └── sponsors/         # Sponsor logos (FE-6)
├── src/
│   ├── app/                  # Next.js routes: one folder = one URL
│   │   ├── page.tsx          #   Home page "/" (FE-4 to FE-9), created in FE-1
│   │   ├── sponsor/          #   "/sponsor" (FE-10)
│   │   ├── apply/            #   "/apply" (FE-12, FE-13)
│   │   ├── hacker-portal/    #   "/hacker-portal" (FE-14)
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
│   │   ├── river-page/       # Scenery, boards and the river bed that the pages after the home page share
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
│   │   ├── river/            # Draws the hero (rivers, floating words, droplets and the opening) and the rivers of the About section
│   │   ├── flyover/          # Draws the hawk's flight after it: the low river, the high view, the stats and the bursting shapes
│   │   └── rate-limit/       # Request limits for sign-up, sign-in, submit and upload (BE-13)
│   └── types/                # Shared TypeScript types
├── supabase/
│   ├── config.toml           # Local Supabase settings (BE-3)
│   ├── templates/            # Sign-up and password reset code emails (BE-3)
│   ├── migrations/           # SQL that builds the schema from scratch with one command (DA-3)
│   └── seed/                 # 100 fake applications for testing (DA-7)
└── tests/
    ├── admin/                # The admin list (BE-9), and scores, notes and decisions (BE-10)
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
npm run typecheck  # check the TypeScript types
npm test         # run the tests
```

### Tests (BE-14)

`npm test` runs every file in `tests/*/`, with Node's own test runner. It needs no Supabase project, no Docker and no `.env.local`.

`tests/permissions/` is the one that matters most. It runs every migration in a real Postgres in memory ([PGlite](https://pglite.dev)), with Supabase's roles and default grants, then tries as a signed-in hacker and as a visitor:

- A hacker reads only their own application, by any id, and can't change it except through `save_draft`
- No hacker or visitor can read or change resumes, decisions, scores, notes, emails, the admin list or any other table. A new table is checked automatically
- Unreleased decisions never reach the hacker
- Hackers can run only `is_admin`, `save_draft` and `my_released_decision`, and visitors no function at all. A new function is refused unless it's added to the list in the test
- Every admin route calls `requireAdmin`, and every application and resume route calls `requireUser`

Run them on their own with `npx tsx --conditions=react-server --test tests/permissions/*.test.ts`. **If one fails, don't merge**: a migration has opened something to browsers.

### Environment variables

Copy `.env.example` to `.env.local` and fill it in with the **test** Supabase project's and Resend's values (Supabase: Project Settings > API Keys). `.env.local` is never committed.

| Variable | Where it runs | What it is |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser and server | The Supabase project's address |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser and server | The public key (`sb_publishable_...`). Row level security limits what it can do |
| `SUPABASE_SECRET_KEY` | Server only | The secret key (`sb_secret_...`). It skips row level security, so only `src/lib/supabase/admin.ts` reads it |
| `NEXT_PUBLIC_SITE_URL` | Browser and server | Where this copy of the site runs. Email links and Google sign-in return here |
| `RESEND_API_KEY` | Server only | Resend key with sending access only (see [docs/email-setup.md](docs/email-setup.md)) |
| `EMAIL_FROM` | Server only | The sender, on our verified domain |
| `ALERT_WEBHOOK_URL` | Server only | Optional. A Discord or Slack webhook for error alerts (BE-15) |
| `NEXT_PUBLIC_APPLICATIONS_OPEN`, `NEXT_PUBLIC_APPLICATIONS_CLOSE` | Browser and server | Optional, test site only. Override the dates in `content/event.ts` to try the "not open yet" and "closed" screens (BE-15) |

Without a `.env.local` the site still runs, using the browser-only preview services. That keeps frontend work possible without a Supabase project.

To check a deploy, open `/api/health`. It answers 200 with `"supabase": "ok", "database": "ok", "email": "ok"` and the live commit, or 503 with the part that's broken.

### Database

The SQL in `supabase/migrations/` builds the tables in order. To apply new migrations to the test project:

```bash
npx supabase login
npx supabase link --project-ref <test project ref>
npx supabase db push
```

### Admins

Admins come from an approved list in the `admins` table. Everyone else who signs in is a hacker, and the server refuses them on every admin page and endpoint. To add an admin, run this in the Supabase SQL editor (the email in lower case):

```sql
insert into public.admins (email) values ('name@example.com');
```

They must sign in with that email, and the email must be verified, before they count as an admin.

Still to add as the tasks land:

- How to load test data (`supabase/seed`) (DA-7)
- How to run the tests (BE-14)

## Environments

There are two Supabase projects, **test** and **production**, so testing never touches real applications. Each deploy gets the values of one of them.

| Environment | Deploys from | Supabase project | Used for |
|---|---|---|---|
| Test | Every merge to `main` | Test | Preview and testing |
| Production | Every merge to `production` | Production | The live site |

Launching production, and what to check before and after, is in [docs/launch-checklist.md](docs/launch-checklist.md) (BE-15).

### Setting up the host (Vercel)

1. Import the GitHub repository into Vercel.
2. In **Settings > Git**, set the production branch to `production` (see [docs/launch-checklist.md](docs/launch-checklist.md)). Every merge to `main` then makes a preview deploy at a fixed address ending in `-git-main-...vercel.app`: that is the test environment.
3. In **Settings > Environment Variables**, add the variables above twice: once for **Preview** with the test project's values, and once for **Production** with the production project's values. Set `SUPABASE_SECRET_KEY` and `RESEND_API_KEY` as **Sensitive**.
4. Open `/api/health` on the `main` preview and check that it says `ok`.

### Keeping the secret key secret

- Only `src/lib/supabase/admin.ts` reads `SUPABASE_SECRET_KEY`, and it starts with `import "server-only"`. If a Client Component imports it, the build fails.
- The secret key never has the `NEXT_PUBLIC_` prefix, so Next.js never copies it into browser code.
- CI builds with a made-up secret key and fails if that value appears in any file sent to browsers (`.github/workflows/ci.yml`).
