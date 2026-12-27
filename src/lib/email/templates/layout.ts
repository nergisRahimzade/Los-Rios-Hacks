import { event } from "../../../../content/event";
import { siteUrl } from "../config";
import type { EmailContent } from "../send";

/** Makes text safe to put in HTML, since names come from hackers. */
export function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
}

type Parts = {
  subject: string;
  greeting: string;
  /** Plain paragraphs. They're escaped, so they can hold anything. */
  paragraphs: string[];
  link: { label: string; path: string };
};

/** One plain, readable layout for every email: a heading, a few paragraphs, and one link. */
export function emailLayout({ subject, greeting, paragraphs, link }: Parts): EmailContent {
  const url = `${siteUrl()}${link.path}`;
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:24px;background:#f4f1ea;font-family:Arial,sans-serif;color:#1d2433">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px">
      <p style="margin:0 0 16px;font-size:18px;font-weight:bold">${escapeHtml(event.name)}</p>
      <p style="margin:0 0 16px">${escapeHtml(greeting)}</p>
      ${paragraphs.map((text) => `<p style="margin:0 0 16px;line-height:1.5">${escapeHtml(text)}</p>`).join("\n      ")}
      <p style="margin:24px 0"><a href="${escapeHtml(url)}" style="background:#1d2433;color:#ffffff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold;display:inline-block">${escapeHtml(link.label)}</a></p>
      <p style="margin:0;font-size:13px;color:#5b6170">You’re getting this because you applied to ${escapeHtml(event.name)}. Reply to this email if you have a question.</p>
    </div>
  </body>
</html>`;
  const text = [
    event.name,
    "",
    greeting,
    "",
    ...paragraphs.flatMap((paragraph) => [paragraph, ""]),
    `${link.label}: ${url}`,
    "",
    `You’re getting this because you applied to ${event.name}. Reply to this email if you have a question.`,
  ].join("\n");
  return { subject, html, text };
}
