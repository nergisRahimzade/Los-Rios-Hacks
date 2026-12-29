# API contract (BE-2)

Every endpoint the site calls: method, path, who can call it, inputs, outputs, errors and a sample response. The endpoints are Next.js Route Handlers in `src/app/api/`, so they share the site's address and its session cookie.

**Status:** draft from backend, waiting for frontend sign-off. The tables behind it are proposed in [schema.md](schema.md), waiting for DA-2.

## How to read this

- **Types.** Inputs and outputs use the TypeScript types the frontend already has, so the screens don't change when the mocks go:
  - `SavedApplication`, `SaveResult`, `SubmitResult`, `HackerStatus` in [`src/lib/application/types.ts`](../src/lib/application/types.ts)
  - `ListQuery`, `ApplicationList`, `DetailPage`, `ApplicationDetail`, `Decision`, `ReleaseResult` in [`src/lib/admin/types.ts`](../src/lib/admin/types.ts)
  - `Answers` in [`src/lib/validation/application.ts`](../src/lib/validation/application.ts)
- **The session decides whose data it is.** No endpoint takes a user id or email. The service methods still take `email` (from the mocks); the real adapters ignore it.
- **Calling it.** Use `apiFetch` from [`src/lib/api/client.ts`](../src/lib/api/client.ts). It sends the cookie, parses JSON and throws an `ApiError` with `status` and `code` for any error answer.
- **Dates** are ISO 8601 strings in UTC, like `"2027-03-02T18:04:11.000Z"`.
- **Nothing is cached.** Every answer has `Cache-Control: no-store`.

## Errors

Every error has the same body, built by `apiError` in [`src/lib/api/errors.ts`](../src/lib/api/errors.ts):

```json
{ "error": { "code": "not-signed-in", "message": "Sign in to continue." } }
```

Screens choose what to show from `code`. `message` is for logs, not for hackers.

| Status | `code` | When |
|---|---|---|
| 400 | `invalid-request` | The body or query is malformed (a bug in the caller) |
| 401 | `not-signed-in` | No session, or it expired |
| 403 | `forbidden` | Signed in but not allowed, for example a hacker calling an admin endpoint |
| 403 | `closed` | Applications are not open yet, or have closed |
| 404 | `not-found` | Nothing there, or nothing this account may see. Others' data answers 404, never 403, so ids can't be probed |
| 409 | `locked` | The application is already submitted |
| 413 | `file-too-large` | The resume is over 5 MB |
| 415 | `not-a-pdf` | The resume isn't a PDF |
| 422 | `incomplete` | Answers are missing or break a rule. `fields` maps question id to the message |
| 429 | `rate-limited` | Too many requests, with a `Retry-After` header in seconds. Limits are in [request-limits.md](request-limits.md) (BE-13) |
| 500 | `server-error` | Something broke on our side |

Any endpoint can answer 401, 429 or 500, so they are not repeated below.

---

## Accounts (BE-3, BE-4)

Sign-up, sign-in, email codes, password reset and Google sign-in go **straight to Supabase Auth** through `src/lib/supabase/browser.ts`. They are not our endpoints. The real `AuthService` in `src/lib/auth/` keeps the same shape as the mock, so the screens don't change.

| Screen action | Supabase call |
|---|---|
| Sign up | `auth.signUp`, which emails a 6-digit code |
| Verify email | `auth.verifyOtp({ type: "email" })` |
| Send a new code | `auth.resend({ type: "signup" })` |
| Sign in | `auth.signInWithPassword` |
| Continue with Google | `auth.signInWithOAuth({ provider: "google" })`, which leaves the site and comes back to `/auth/callback` |
| Forgot password | `auth.resetPasswordForEmail`, which emails a 6-digit code |
| Set a new password | `auth.verifyOtp({ type: "recovery" })`, then `auth.updateUser({ password })` |
| Sign out | `auth.signOut` |

### `GET /auth/callback`

Where Google sign-in returns. Not called by our code: the browser lands here.

- **Query:** `code` (from Supabase), optional `next` (a path on this site, default `/hacker-portal`)
- **Does:** swaps `code` for a session cookie, then redirects to `next`
- **On failure:** redirects to `/sign-in?error=callback`

### `GET /api/me`

Who is signed in, and whether they're an admin. Use it to show or hide the admin link. The admin endpoints check again on their own, so hiding the link is not the protection.

- **Who:** anyone signed in
- **Output:** `{ email: string; role: "hacker" | "admin" }`

```json
{ "email": "ana.lopez@example.com", "role": "hacker" }
```

---

## Application (BE-5, BE-6)

Each account has exactly one application. It's created on the first save.

### `GET /api/application`

Loads the signed-in hacker's application. A new account gets an empty draft.

- **Who:** a signed-in hacker, for their own application
- **Output:** `SavedApplication`
- **Note:** `status` is what the hacker may know. It says `"in_review"` until decisions are released, even when an admin has already decided.

```json
{
  "answers": { "email": "ana.lopez@example.com", "firstName": "Ana", "school": "American River College" },
  "submittedAt": null,
  "status": "draft"
}
```

### `PATCH /api/application`

Saves the answers that changed. Answers not named are kept, so two open tabs don't undo each other's work.

- **Who:** a signed-in hacker, for their own draft
- **Input:** `{ "changes": Answers }`. Each key is a question id from `application-questions.ts`; each value is a string, or a list of strings for a checklist. An empty string clears an answer.
- **Output:** `{ "result": SaveResult }`. `"locked"` means it was already submitted and nothing changed.
- **Errors:** 400 `invalid-request` for an unknown question id, a wrong type or an answer over the size limit

Drafts are **not** checked against the rules: half-finished answers are allowed until submit.

```json
{ "result": "saved" }
```

### `POST /api/application/submit`

Checks the saved answers again on the server, keeps only `cleanAnswers`, then locks them.

- **Who:** a signed-in hacker, for their own draft
- **Input:** none. It submits what's saved, so save first.
- **Server checks:** every required answer and rule from the shared rules file, eligibility (18 or older; a current student, or graduated in April 2025 or later) and the application dates (`content/event.ts`)
- **Output:** `200` and `SubmitResult` with `status: "submitted"`. Submitting twice answers 200 with the first `submittedAt`.
- **Errors:** 403 `closed`; 422 `incomplete` with `fields`
- **After:** sends the confirmation email (BE-8)

```json
{ "status": "submitted", "submittedAt": "2027-03-02T18:04:11.000Z" }
```

```json
{
  "error": {
    "code": "incomplete",
    "message": "Some answers are missing or need a fix.",
    "fields": { "whyAttend": "Tell us why you want to come." }
  }
}
```

---

## Resume (BE-7)

One PDF per application, up to 5 MB, kept private. The file's name is saved separately as the `resume` answer, by `PATCH /api/application`.

Uploading takes three steps, because hosts limit request bodies below 5 MB (Vercel: 4.5 MB), so the file goes straight to storage instead of through our server. `uploadResume` in `src/lib/application/api-applications.ts` does all three.

### `POST /api/resume`

Starts an upload: a one-time token to upload one new file to the private bucket.

- **Who:** a signed-in hacker, while their application is a draft (an empty draft is created if needed)
- **Input:** none
- **Output:** `{ "path": string; "token": string }`
- **Errors:** 409 `locked`
- **Next:** the browser uploads the file with `supabase.storage.from("resumes").uploadToSignedUrl(path, token, file)`. The bucket refuses files over 5 MB or not sent as `application/pdf`.

```json
{ "path": "8f0c…/3b1e….pdf", "token": "eyJhbGciOi…" }
```

### `PUT /api/resume`

Finishes an upload: checks the stored file and makes it the resume, replacing any earlier one.

- **Who:** a signed-in hacker, while their application is a draft
- **Input:** `{ "path": string; "fileName": string }`. `path` must be one this hacker got from `POST`
- **Server checks:** size, and that the file starts like a PDF (it reads the bytes, since anyone can rename a file). A file that fails is deleted
- **Output:** `{ "fileName": string; "size": number }`
- **Errors:** 400 `invalid-request` (someone else's path, or nothing uploaded), 409 `locked`, 413 `file-too-large`, 415 `not-a-pdf`

```json
{ "fileName": "ana-lopez-resume.pdf", "size": 182044 }
```

### `DELETE /api/resume`

Removes the resume.

- **Who:** a signed-in hacker, while their application is a draft
- **Output:** `204`, no body. Answers 204 even if there was none.
- **Errors:** 409 `locked`

### `GET /api/resume`

A link to the hacker's own resume that works for 10 minutes.

- **Who:** a signed-in hacker, for their own resume
- **Output:** `{ "url": string; "expiresAt": string }`
- **Errors:** 404 `not-found` when there is none

```json
{ "url": "https://…supabase.co/storage/v1/object/sign/resumes/…?token=…", "expiresAt": "2027-03-02T18:14:11.000Z" }
```

---

## Mentor, judge and sponsor applications

No account is needed. The mentor and judge forms open from Get involved on the home page; the sponsor form is at the bottom of `/sponsor`, which both "Sponsor us" and "Become a sponsor" open.

| Method and path | Input | Output |
|---|---|---|
| `POST /api/role-applications` | `{ role: "mentor" \| "judge" \| "sponsor", name, email, company?, linkedin?, message? }` | 201 `{ result: "sent" }` |
| `GET /api/admin/role-applications?role=sponsor` | Admins only | `StoredRoleApplication[]`, newest first |

- `company` is required from sponsors and ignored for the others. `linkedin` is required from mentors and judges (a linkedin.com address, saved as a full `https://` link) and ignored for sponsors
- Limits: name 200, email 254, company 200, LinkedIn 300, message 1000 characters
- 400 `invalid-request` for an unknown role, 422 `incomplete` with `fields` for missing or too-long answers
- 429 `rate-limited` after 3 applications from one email for one role in a day, or 10 from one IP address in an hour
- A request that fills the hidden `website` field gets 201 and nothing is saved

---

## Admin (week 2: BE-9 to BE-12)

Every endpoint under `/api/admin/` checks the admin role on the server first and answers 403 `forbidden` to anyone else. Answers never include sensitive answers (`reviewAnswers`, DA-9). The shapes match `AdminService` in `src/lib/admin/types.ts`; with Supabase set up, the pages use these endpoints instead of the mock.

| Method and path | Input | Output | Task |
|---|---|---|---|
| `GET /api/admin/applications` | `ListQuery` as query: `search`, `status`, `school`, `sort`, `page` | `ApplicationList` (20 a page) | BE-9 |
| `GET /api/admin/applications/{id}` | The same query, for previous and next | `DetailPage`; 404 if none | BE-10 |
| `PUT /api/admin/applications/{id}/scores` | `{ "scores": Record<criterionId, 1–5> }` | `ApplicationDetail` | BE-10 |
| `POST /api/admin/applications/{id}/notes` | `{ "text": string }` | `ApplicationDetail` | BE-10 |
| `POST /api/admin/decisions` | `{ "ids": string[]; "decision": Decision \| null }` | `{ "changed": ApplicationDetail[] }`. All or none | BE-10 |
| `POST /api/admin/release` | `{ "version": string }` (the `unreleasedVersion` the admin confirmed) | `{ "result": "released", "released": number }`, or 409 `changed` | BE-11 |
| `GET /api/cron/emails` | `Authorization: Bearer $CRON_SECRET` (Vercel Cron only) | `{ "sent": number, "failed": number }` | BE-11 |
| `GET /api/admin/export` | The list query, without `page` | `text/csv` file | BE-12 |

### `GET /api/admin/applications`

Every submitted application, 20 a page. Drafts are only counted.

- **Search:** each word must be part of the name or email. Capitals and accents don't matter
- **Sort:** `newest` (default), `oldest`, `name`, `highest`, `lowest`. Applications without a score come last in both score orders
- **Page:** a page past the end gives the last one, and `page` says which
- **Counts** (`submitted`, `drafts`, `unreleased`, `undecided`) ignore the search and filters
- **Errors:** 400 `invalid-request` for an unknown `status`, `school`, `sort` or `page`, so a mistyped filter never lists everyone

```json
{
  "rows": [
    {
      "id": "e7180fc1-1767-4e8d-bd94-30bf58efcaad",
      "name": "Ana Lopez",
      "email": "ana.lopez@example.com",
      "school": "American River College",
      "schoolName": "American River College",
      "status": "in_review",
      "released": null,
      "submittedAt": "2027-03-02T18:04:11.000Z",
      "score": 4.33
    }
  ],
  "total": 1, "page": 1, "pageSize": 20,
  "submitted": 100, "drafts": 14, "undecided": 60,
  "unreleased": { "accepted": 20, "waitlisted": 10, "rejected": 10 },
  "unreleasedVersion": "059f177b…"
}
```

Every score, note and decision records who made it and when (BE-10), in `change_history`.

**BE-10 details:**
- An id that doesn't exist, or belongs to a draft, answers 404 `not-found`. For decisions, one such id means none are changed
- **Scores** need a whole 1 to 5 for every criterion in `content/scoring.ts`. Scoring again replaces your own. The first score moves the application from Submitted to In review
- **Notes** are 1 to 1000 characters
**BE-11 details:**
- **Release** shows every unreleased decision to its hacker in one transaction, so they all appear at the same moment. If any decision changed after the admin's list was loaded, the version no longer matches, nothing is released and the answer is 409 `changed`. Releasing again with nothing waiting releases 0 and sends nothing
- Each released decision queues one email in `email_log`. The first batch goes out right after the release; Vercel Cron sends the next one daily at 17:00 UTC (9 or 10 a.m. in Sacramento)
- A batch sends at most `EMAIL_DAILY_LIMIT` (100) minus `EMAIL_RESERVE` (50, kept for sign-in codes and confirmations) minus what was sent so far that UTC day, which is how Resend counts its limit. Confirmations waiting after a failure go first
- An email Resend refuses 3 times (a bad address, for example) is given up (`gave_up_at`) and no longer retried
- A decision changed after release is released again with the next release, and its new email is sent once. An email of a kind the person already got is never sent again
- Hackers read only their own released decision, through `my_released_decision()`

- **Decisions** take 1 to 100 ids. `decision` must be sent: null takes a decision back, except one that's already released. `changed` leaves out applications that already had that decision
- `resumeUrl` works for 10 minutes. `reviewer`, `author` and `by` are the admin's email, or "You"

**BE-12 details:**
- **Export** answers `text/csv` as a download, with every application that matches the list's search and filters, in its order, all pages at once. Add `totals=1` for counts by status, school, shirt size and dietary need instead. Columns and totals are in [export-columns.md](export-columns.md)
