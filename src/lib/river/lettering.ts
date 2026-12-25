import { navy, paper, shadow, sun, water } from "./colors";
import { fill, type Canvas, type Point } from "./shapes";

export type Glyph = { char: string; index: number; width: number; x: number; cutOut: boolean };
export type Scrap = { paper: string; ink: string };

type SpacingOptions = { cutOut?: "first" | "all" | "none"; padding?: number; gap?: number };

/** The river's font, which Next.js serves under a name of its own. */
let family = "";
export function displayFont(size: number) {
  if (!family) {
    const families = getComputedStyle(document.documentElement).getPropertyValue("--font-caprasimo");
    // Leaves out the stand-in font after it, which not every device has.
    family = families.split(",")[0] || "serif";
  }
  return `400 ${size}px ${family}`;
}

/** The letters are measured, so nothing can be placed before the font is here. */
export const loadDisplayFont = () => document.fonts.load(displayFont(30));

/** Places letters side by side. `x` is each letter's middle, measured from the start of the word. */
export function spell(
  c: Canvas,
  text: string,
  size: number,
  { cutOut = "first", padding = 0.11, gap = 0.02 }: SpacingOptions = {},
) {
  c.font = displayFont(size);
  let x = 0;
  const glyphs = [...text].map((char, index): Glyph => {
    const isCutOut = cutOut === "all" ? char !== " " : cutOut === "first" && index === 0;
    const width = c.measureText(char).width;
    const space = width + (isCutOut ? size * padding * 2 : 0);
    const glyph = { char, index, width, x: x + space / 2, cutOut: isCutOut };
    x += space + size * (isCutOut ? gap + 0.05 : gap);
    return glyph;
  });
  return { glyphs, width: x - size * gap };
}

/** A piece of paper with a flat shadow. */
function drawPaper(c: Canvas, corners: Point[], color: string, size: number) {
  c.save();
  c.translate(size * 0.05, size * 0.06);
  fill(c, corners, shadow);
  c.restore();
  fill(c, corners, color);
}

const scrapTurns = [-0.055, 0.05, -0.035, 0.06];
const letterTurns = [0.03, -0.035, 0.025, -0.03, 0.035];
const letterHeights = [1.4, -2, 2, -1.4];

/** One letter cut out of paper, standing on the current origin. */
export function drawScrap(c: Canvas, glyph: Glyph, size: number, { paper: color, ink }: Scrap, padding = 0.11, turn = 0) {
  c.save();
  c.font = displayFont(size);
  c.rotate(scrapTurns[(glyph.index + turn) % 4]);
  const half = glyph.width / 2 + size * padding;
  const slant = size * 0.02;
  const top = size * 0.806;
  const bottom = size * 0.13;
  drawPaper(
    c,
    [
      [-half - slant, slant - top],
      [half - slant, -top - slant * 2],
      [half + slant * 2, bottom - slant],
      [slant - half, bottom + slant],
    ],
    color,
    size,
  );
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.fillStyle = ink;
  c.fillText(glyph.char, 0, 0);
  c.restore();
}

type WordOptions = SpacingOptions & { scraps: Scrap[]; shade?: string };

/** A word in the sign's cut-out letters, centered on x and standing on y. */
export function drawWord(c: Canvas, text: string, x: number, y: number, size: number, options: WordOptions) {
  const { glyphs, width } = spell(c, text, size, options);
  const place = (glyph: Glyph, draw: () => void) => {
    c.save();
    c.translate(x - width / 2 + glyph.x, y);
    draw();
    c.restore();
  };
  for (const glyph of glyphs) {
    if (glyph.cutOut || glyph.char === " ") continue;
    place(glyph, () => {
      c.rotate(letterTurns[glyph.index % 5]);
      c.translate(0, (letterHeights[glyph.index % 4] * size) / 100);
      c.textAlign = "center";
      c.textBaseline = "alphabetic";
      if (options.shade) {
        c.fillStyle = options.shade;
        c.fillText(glyph.char, size * 0.04, size * 0.045);
      }
      c.fillStyle = navy;
      c.fillText(glyph.char, 0, 0);
    });
  }
  for (const glyph of glyphs) {
    if (!glyph.cutOut) continue;
    const scrap = options.scraps[glyph.index % options.scraps.length];
    place(glyph, () => drawScrap(c, glyph, size, scrap, options.padding));
  }
}

/** A line of text on a strip of cream paper. It shrinks to fit `maxWidth`. */
export function drawStrip(c: Canvas, text: string, x: number, y: number, size: number, turn: number, maxWidth = Infinity) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.font = displayFont(size);
  const natural = c.measureText(text).width + size * 0.84;
  const fitted = size * Math.min(1, maxWidth / natural);
  c.font = displayFont(fitted);
  const half = c.measureText(text).width / 2 + fitted * 0.42;
  drawPaper(
    c,
    [
      [-half - 3, -fitted * 0.86],
      [half, -fitted * 0.94],
      [half + 4, fitted * 0.36],
      [2 - half, fitted * 0.42],
    ],
    paper.cream,
    fitted,
  );
  c.fillStyle = navy;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.fillText(text, 0, fitted * 0.1);
  c.restore();
}

export const scraps = {
  navy: { paper: navy, ink: paper.letter },
  gold: { paper: sun.gold, ink: navy },
  cream: { paper: paper.cream, ink: navy },
};

export const letterShade = water.pale;
