import "server-only";

/**
 * Error alerts (BE-15). Every server error is logged, which Vercel keeps under Logs. When
 * `ALERT_WEBHOOK_URL` is set, it's also posted to a Discord or Slack channel so organizers hear
 * about it while it's happening. The alert says where it broke and the error's message, never who
 * the request was from or what they sent.
 */

/** One alert per place per 10 minutes, per server instance, so an outage doesn't flood the channel. */
const QUIET_MS = 10 * 60 * 1000;
const lastSent = new Map<string, number>();

const describe = (error: unknown) =>
  (error instanceof Error ? `${error.name}: ${error.message}` : String(error)).slice(0, 500);

export async function reportError(where: string, error: unknown) {
  console.error(`[${where}]`, error);

  const url = process.env.ALERT_WEBHOOK_URL;
  if (!url) return;
  const now = Date.now();
  if (now - (lastSent.get(where) ?? 0) < QUIET_MS) return;
  lastSent.set(where, now);

  const environment = process.env.VERCEL_ENV ?? "local";
  const text = `Los Rios Hacks (${environment}): error in ${where}\n${describe(error)}`;
  try {
    // Discord reads `content`, Slack reads `text`.
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: text, text }),
      signal: AbortSignal.timeout(3000),
    });
  } catch (sendError) {
    console.error("[alerts] could not post the alert", sendError);
  }
}
