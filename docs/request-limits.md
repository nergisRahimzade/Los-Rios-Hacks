# Request limits (BE-13)

Limits stop one person, or a script, from flooding the forms, filling storage or using up the day's emails. Every limit answers **429** with `rate-limited` and a `Retry-After` header, and each screen shows a plain message.

## Our API

Counted in the database (`request_counts`, through `take_request()`), so every Vercel instance shares the same count. The numbers are in `src/lib/rate-limit/index.ts`.

| What | Counted per | Limit | Screen message |
|---|---|---|---|
| Submit the application | Account | 5 an hour | "Wait an hour and try again." |
| Start a resume upload | Account | 10 an hour | "Wait an hour and try again." |
| Save the draft | Account | 300 per 10 minutes | Shown as a failed save, which the form already retries |
| Mentor, judge or sponsor application | IP address (hashed) | 10 an hour | "Try again in an hour." |
| Same email, same role | Email | 3 a day (from before BE-13) | Same as above |

- **Windows are fixed** (for example 2:00 to 3:00). Someone can use a limit at 2:59 and again at 3:00, so a burst can reach twice the limit. That's fine for these numbers, and it's one database row per person per window.
- **IP addresses are hashed** before they're stored, and rows older than a day are cleared.
- **If the count can't be reached**, the request goes on and the error is logged. A broken limiter shouldn't stop hackers from applying before the deadline.
- People sharing a network (a campus Wi-Fi) share the IP limit. 10 an hour is far more than a real team sends.

## Supabase Auth: sign-up, sign-in and codes

These go from the browser to Supabase directly, so Supabase's own limits apply. `supabase/config.toml` sets them for a local Supabase. **Set the same numbers on each hosted project** (Test and production) under **Authentication > Rate Limits**:

| Setting | Value | Why |
|---|---|---|
| Rate limit for sending emails | 30 an hour | Sign-up and reset codes. Leaves most of Resend's 100 a day for confirmations and decisions |
| Rate limit for sign-ups and sign-ins | 30 per 5 minutes, per IP | Stops password guessing. A whole class signing up from one Wi-Fi may hit it, so raise it for an in-person sign-up event |
| Rate limit for token verifications | 30 per 5 minutes, per IP | Stops guessing the 6-digit codes |
| Rate limit for token refreshes | 150 per 5 minutes, per IP | Supabase's default |

Also kept from BE-3: one code a minute per email address (`max_frequency`). The screens show "Too many tries in a short while" for Supabase's `over_request_rate_limit` and `over_email_send_rate_limit`.
