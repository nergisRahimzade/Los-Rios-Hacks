import "server-only";
import { createHash } from "node:crypto";
import { apiError } from "@/lib/api/errors";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Request limits (BE-13), counted in the database so every server instance shares them. Sign-up,
 * sign-in and the emailed codes go to Supabase Auth directly, which has its own limits
 * (docs/request-limits.md).
 */
export const limits = {
  /** Submitting the application, per account. It only works once, so a few tries is plenty. */
  submit: { max: 5, perSeconds: 60 * 60 },
  /** Starting a resume upload, per account. */
  upload: { max: 10, perSeconds: 60 * 60 },
  /** Saving the draft, per account. The form saves about once a second while typing. */
  save: { max: 300, perSeconds: 10 * 60 },
  /** Mentor, judge and sponsor applications, per IP address (no account needed). */
  roleApplication: { max: 10, perSeconds: 60 * 60 },
} as const;

export type LimitName = keyof typeof limits;

/**
 * The visitor's IP address, hashed so it's never stored. On Vercel, the first `x-forwarded-for`
 * entry is the visitor; other hosts may need a different header.
 */
export function ipKey(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  return "ip:" + createHash("sha256").update(ip).digest("hex").slice(0, 32);
}

/**
 * Counts one request. A 429 answer when it's over the limit, or null to go on. If the count can't
 * be reached, the request goes on: a broken limiter shouldn't stop hackers from applying.
 */
export async function checkLimit(name: LimitName, who: string): Promise<Response | null> {
  const { max, perSeconds } = limits[name];
  const { data, error } = await createAdminClient().rpc("take_request", {
    limit_name: name,
    who,
    max_hits: max,
    per_seconds: perSeconds,
  });
  if (error) {
    console.error(`[rate limit] ${name}: ${error.message}`);
    return null;
  }
  if (data === true) return null;
  const minutes = Math.round(perSeconds / 60);
  const response = apiError(
    429,
    "rate-limited",
    `Too many requests. Wait up to ${minutes} minutes and try again.`,
  );
  // Seconds until this window ends.
  response.headers.set("Retry-After", String(perSeconds - (Math.floor(Date.now() / 1000) % perSeconds)));
  return response;
}
