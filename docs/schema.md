# Database schema (DA-2)

Tables: users, applications, resumes, reviews, decisions, change history.

**Status:** proposed by backend so the API contract ([api-contract.md](api-contract.md)) and week 1 backend work could start. The data team owns this (DA-2): change anything here, and backend will follow. Tables marked **week 2** are not built yet.

All tables are in Postgres on Supabase, in the `public` schema, with row level security (RLS) turned on. With RLS on, a table answers **nothing** unless a policy allows it, so each table below lists exactly what hackers can read. The server's secret-key client skips RLS, and is used only after the code has checked the caller.

## users

Supabase Auth's own `auth.users` table. We don't copy it. Other tables point to `auth.users.id` (a uuid). Signing up with email and with Google using the same address gives one row (BE-3).

## admins (BE-4)

The approved list of admins. Anyone not on it is a hacker.

| Column | Type | Notes |
|---|---|---|
| `email` | text, primary key | Stored in lower case |
| `added_at` | timestamptz | |

- **Hackers can read:** nothing. The database function `is_admin()` answers for the signed-in user only.
- **Changed by:** an organizer, in the Supabase SQL editor.

## applications (BE-5, BE-6)

One per account, created on the first save.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid, primary key | |
| `user_id` | uuid, unique | `auth.users.id`. Deleting the account deletes the application |
| `answers` | jsonb | Question id to answer, as in `Answers`. Sensitive answers stay in here; the API removes them for reviewers (DA-9) |
| `status` | text | `draft`, `submitted` or `in_review`. Decisions live in `decisions` so hackers can't see them early |
| `created_at`, `updated_at` | timestamptz | |
| `submitted_at` | timestamptz | Null while a draft |

- **Hackers can read:** their own row.
- **Hackers can change:** their own row, only through the functions `save_draft` and `submit_application`, and only while it's a draft. There's no direct write access.

## resumes (BE-7)

| Column | Type | Notes |
|---|---|---|
| `application_id` | uuid, primary key | One resume per application |
| `storage_path` | text | Where the file is in the private `resumes` storage bucket: `{user_id}/{random id}.pdf`. Each upload gets a new name, so a failed upload never replaces the one in use |
| `file_name` | text | The name the hacker's file had, for admins to see |
| `size` | integer | Bytes, up to 5 MB |
| `uploaded_at` | timestamptz | |

- **Hackers can read:** nothing directly. They open their own file through a link that expires (`GET /api/resume`).
- The bucket is private, accepts only `application/pdf`, and limits files to 5 MB. It has no storage policies, so no session can list, read or write files: the server does, with the secret key.

## email_log (BE-8)

One row per email sent, so no one gets the same email twice, even if a send runs again.

| Column | Type | Notes |
|---|---|---|
| `application_id` | uuid | |
| `kind` | text | `confirmation`, `accepted`, `waitlisted` or `rejected` |
| `sent_at` | timestamptz | Null until Resend accepts it |
| `resend_id` | text | Resend's id for the email |
| `claimed_at` | timestamptz | When a batch took it (BE-11). Other batches skip it for 15 minutes |
| `refusals` | integer | How many times Resend refused this email itself, such as a bad address (BE-11) |
| `gave_up_at` | timestamptz | Set after 3 refusals: batches stop trying it (BE-11) |

Primary key: (`application_id`, `kind`). **Hackers can read:** nothing.

## reviews (BE-9, BE-10)

| Column | Type | Notes |
|---|---|---|
| `application_id` | uuid | |
| `reviewer_id` | uuid | The admin |
| `scores` | jsonb | Criterion id to 1–5, as in `content/scoring.ts` |
| `saved_at` | timestamptz | |

Primary key: (`application_id`, `reviewer_id`): scoring again replaces it. **Hackers can read:** nothing.

## notes (BE-10)

`id`, `application_id`, `author_id`, `text` (up to 1000 characters), `written_at`. **Hackers can read:** nothing.

## decisions (table: BE-9, filled by BE-10 and BE-11)

| Column | Type | Notes |
|---|---|---|
| `application_id` | uuid, primary key | |
| `decision` | text | `accepted`, `waitlisted` or `rejected` |
| `decided_by`, `decided_at` | uuid, timestamptz | |
| `released_decision` | text | What the hacker sees. Null until released |
| `released_at` | timestamptz | |

**Hackers can read:** only `released_decision` for their own application, through `my_released_decision()`.

**Releasing (BE-11):** `release_decisions(actor, seen_version)` copies every `decision` into `released_decision` in one statement, if `unreleased_version()` still matches what the admin confirmed. It writes a `release` row to `change_history` for each, and queues each email in `email_log`.

## admin_application_rows (BE-9)

A view with one row per submitted application, for the admin list: name, email, school, status, decision and each reviewer's scores. It leaves every other answer out. **Hackers can read:** nothing.

## change_history (BE-10)

`id`, `application_id`, `actor_id`, `action` (`score`, `status`, `note`, `decide` or `release`), `details` (jsonb, what it changed `from` and `to`), `at`.

Every admin change goes through a database function (`save_review`, `add_note`, `decide_applications`) that writes the change and its history row together. Rows can't be edited or deleted, except with the application itself. **Hackers can read:** nothing.

## Hacker status

What `GET /api/application` sends as `status`:

| Stored | Hacker sees |
|---|---|
| `applications.status = draft` | `draft` |
| `submitted` | `received` |
| `in_review`, or any unreleased decision | `in_review` |
| A released decision | `accepted`, `waitlisted` or `not_accepted` |

## role_applications

Mentor, judge and sponsor applications. `id`, `role` (`mentor`, `judge` or `sponsor`), `name`, `email` (lower case), `company` (sponsors only, null for the others), `linkedin` (mentors and judges, a full `https://` link; empty for ones sent before it was asked), `message`, `sent_at`.

No account is linked. Only the server reads and writes it, with the secret key, through `add_role_application` (at most 3 a day per email and role) and `admin_role_applications`.
