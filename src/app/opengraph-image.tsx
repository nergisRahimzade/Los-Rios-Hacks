import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { event } from "../../content/event";

/** The picture that messages and social posts show for a shared link, on every page. */
export const alt = `${event.name}, ${event.dateLabel}. The sun rises behind a river.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const font = await readFile(join(process.cwd(), "assets/fonts/ElsieSwashCaps-Black.ttf"));

/** The site's palette, in any notation. Tailwind classes don't work in here. */
const css = await readFile(join(process.cwd(), "src/app/globals.css"), "utf8");
const colors = Object.fromEntries(
  [...css.matchAll(/--color-([\w-]+):\s*([^;]+);/g)].map(([, name, color]) => [name, color]),
);

const sun = [
  ["dusk", 560],
  ["lilac", 475],
  ["rose", 395],
  ["coral", 320],
  ["orange", 250],
  ["gold", 185],
  ["mist", 122],
] as const;

const scene = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">
    <path fill="${colors.night}" d="M0 0H1200V630H0Z"/>
    ${sun.map(([color, r]) => `<circle cx="900" cy="470" r="${r}" fill="${colors[color]}"/>`).join("")}
    <path fill="${colors.deep}" d="M0 474C190 420 350 462 550 454C750 446 980 426 1200 462V630H0Z"/>
    <path fill="${colors.reed}" d="M0 516C220 474 430 508 670 494C900 480 1050 488 1200 506V630H0Z"/>
    <path fill="${colors.river}" d="M872 486C860 536 700 568 480 630H1190C1070 566 960 536 930 485Z"/>
    <path fill="${colors.glint}" d="M888 486C882 540 800 580 690 630H960C940 580 922 536 914 485Z"/>
  </svg>`;

export default function LinkPreviewImage() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", color: colors.night }}>
        <img
          alt=""
          src={`data:image/svg+xml,${encodeURIComponent(scene)}`}
          {...size}
          style={{ position: "absolute" }}
        />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            margin: "auto 0 auto 70px",
            width: 620,
          }}
        >
          <div
            style={{
              padding: "28px 48px 40px",
              border: `8px solid ${colors.gold}`,
              borderRadius: 36,
              background: colors.night,
              color: colors.butter,
              fontSize: 112,
              lineHeight: 1.05,
            }}
          >
            {event.name}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginTop: 24,
              padding: "14px 36px 20px",
              border: `6px solid ${colors.night}`,
              borderRadius: 28,
              background: colors.mist,
              fontSize: 40,
            }}
          >
            {event.dateLabel}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Elsie Swash Caps", data: font }] },
  );
}
