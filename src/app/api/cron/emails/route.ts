import { timingSafeEqual } from "node:crypto";
import { reportError } from "@/lib/alerts";
import { apiError, apiJson } from "@/lib/api/errors";
import { sendEmailBatch } from "@/lib/email/batch";

export const maxDuration = 60;

function isFromCron(request: Request) {
  const secret = process.env.CRON_SECRET;
  const sent = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  return (
    Boolean(secret) &&
    sent.length === expected.length &&
    timingSafeEqual(Buffer.from(sent), Buffer.from(expected))
  );
}

/**
 * GET /api/cron/emails: the daily email batch (BE-11). Vercel Cron calls it once a day (vercel.json)
 * with `Authorization: Bearer $CRON_SECRET`. Anyone else gets 401.
 */
export async function GET(request: Request) {
  if (!isFromCron(request)) return apiError(401, "not-signed-in", "Only the scheduled job can call this.");
  try {
    return apiJson(await sendEmailBatch());
  } catch (error) {
    await reportError("email batch", error);
    return apiError(500, "server-error", "The email batch failed.");
  }
}
