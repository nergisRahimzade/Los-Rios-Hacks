import { navy, paper, sun, water } from "./colors";
import { displayFont, drawScrap, scraps, spell, type Glyph } from "./lettering";
import type { River, Slice } from "./river";
import { brush, clamp01, fill, inside, type Canvas, type Point } from "./shapes";

/** What a visitor is doing with a link. `hover` and `rest` move from 0 to 1. */
export type LinkState = {
  hover: number;
  /** How far a floating word has come to rest */
  rest: number;
  pressed: boolean;
  focused: boolean;
  current: boolean;
};

export type Spot = { x: number; y: number; angle: number };

/** The path the words float along, and how large they are at each part of it, 0 to 1. */
export type Lane = {
  river: River;
  /** Where the path runs, from the left bank (0) to the right bank (1) */
  across: (slice: Slice) => number;
  from: number;
  to: number;
  size: (part: number) => number;
  /** How far the words tilt and drift. 1 is normal. */
  sway: number;
};

/** Where a word came to rest: the gap it leans toward, its height, its tilt, and its own rhythm. */
const resting = [
  { shift: 0.1, height: 0.2, tilt: -0.17, seconds: 7.1 },
  { shift: -0.18, height: -0.26, tilt: 0.19, seconds: 6.2 },
  { shift: 0.1, height: 0.16, tilt: -0.1, seconds: 8.3 },
  { shift: -0.04, height: -0.24, tilt: 0.21, seconds: 5.7 },
  { shift: 0.18, height: 0.2, tilt: -0.14, seconds: 7.7 },
  { shift: -0.12, height: -0.1, tilt: 0.12, seconds: 6.6 },
  { shift: 0.1, height: 0.1, tilt: -0.12, seconds: 8 },
  { shift: -0.1, height: -0.2, tilt: 0.2, seconds: 5.9 },
];

/** Letters sit a little unevenly too. */
const looseLetters = [
  { turn: 0.09, drop: 0.02 },
  { turn: -0.11, drop: -0.05 },
  { turn: 0.06, drop: 0.06 },
  { turn: -0.07, drop: -0.02 },
  { turn: 0.12, drop: 0.04 },
  { turn: -0.05, drop: -0.06 },
  { turn: 0.08, drop: -0.01 },
  { turn: -0.1, drop: 0.05 },
  { turn: 0.05, drop: -0.04 },
];

/** Grows a little past 1, then settles there. */
const pop = (n: number) => {
  const t = clamp01(n) - 1;
  return 1 + 2.5 * t ** 3 + 1.5 * t ** 2;
};

type LaneSpot = (distance: number) => Spot;

/** A word that floats on a river the way a fallen leaf does. */
export class FloatingWord {
  private time = 0;
  private motion = 0;
  private slide = 0;
  private drop = 0;
  private tilt = 0;
  /** Seconds since the word came up from under the water, while the river is still filling */
  private age: number | null = null;

  constructor(
    readonly text: string,
    private readonly index: number,
    private readonly size: number,
    private readonly start: number,
    readonly width: number,
    readonly gap: number,
    private readonly glyphs: Glyph[],
    private readonly lane: LaneSpot,
    private readonly sway: number,
  ) {
    this.float(0, 1);
  }

  private get middle() {
    return this.start + this.width / 2;
  }

  get center() {
    return this.spot(this.middle);
  }

  /** Moves the word to its place at a time. `rest` 1 holds it still. */
  float(time: number, rest: number, age: number | null = null) {
    const { size, sway, index } = this;
    const { height, tilt, seconds } = resting[index % resting.length];
    const speed = (Math.PI * 2) / seconds;
    const phase = index * 2.4;
    this.time = time;
    this.age = age;
    this.motion = (1 - rest) * sway;
    const arriving = age === null ? 0 : (1 - clamp01(age)) ** 3 * size * 1.5;
    this.slide = size * 0.27 * this.motion * Math.sin(time * speed * 0.73 + phase) - arriving;
    this.drop = size * (height * sway + 0.13 * this.motion * Math.sin(time * speed + phase * 1.7));
    this.tilt =
      (tilt * sway + 0.05 * this.motion * Math.sin(time * speed * 0.86 + phase + 1)) *
      Math.min(1, (size * 4.6) / this.width);
  }

  /** A spot on the word's own line, wherever the word floats right now. */
  private spot(distance: number): Spot {
    const { x, y, angle } = this.lane(distance + this.slide);
    const below = this.drop + this.tilt * (distance - this.middle);
    return {
      x: x - Math.sin(angle) * below,
      y: y + Math.cos(angle) * below,
      angle: angle + Math.atan(this.tilt),
    };
  }

  private beside(distance: number, below: number): Point {
    const { x, y, angle } = this.spot(distance);
    return [x - Math.sin(angle) * below, y + Math.cos(angle) * below];
  }

  draw(c: Canvas, { hover, pressed, focused, current }: LinkState) {
    if (this.age !== null && this.age <= 0) return;
    if (current) this.drawPatch(c, water.foam, water.pale, "#ffffff", false);
    else if (hover < 1) this.drawAtRest(c);
    if (hover <= 0) return;

    const sunlit = () => {
      if (focused) {
        fill(c, this.patch(this.size * 0.2), paper.cream);
        fill(c, this.patch(this.size * 0.09), navy);
      }
      if (pressed) this.drawPatch(c, sun.shade, sun.deepShade, null, true);
      else this.drawPatch(c, sun.gold, sun.shade, sun.shine, true);
    };
    if (hover < 1) inside(c, this.sweep(hover), sunlit);
    else sunlit();
  }

  private drawAtRest(c: Canvas) {
    const { size, start, width, time, index } = this;
    this.drawRipples(c);
    // Deep water stays around the letters, so they read anywhere on the river.
    this.drawLetters(c, (char) => {
      c.strokeStyle = water.deep;
      c.lineWidth = size * 0.26;
      c.strokeText(char, 0, size * 0.01);
    });
    const letters = (color: string, dx = 0, dy = 0) =>
      this.drawLetters(c, (char) => {
        c.fillStyle = color;
        c.fillText(char, dx, dy);
      });
    letters("#2a4a8c", size * 0.035, size * 0.075);
    letters(water.foam);

    // Below the waterline the letters take the next blue down.
    const breath = this.motion * Math.sin(time * 1.1 + index * 1.9);
    const wet = Array.from({ length: 25 }, (_, i) => {
      const wave = Math.sin(((i / 24) * 1.4 - time * 0.12) * 5 + index * 1.7);
      return this.beside(
        start - size * 0.3 + ((width + size * 0.6) * i) / 24,
        size * (0.12 + 0.03 * breath + 0.07 * wave),
      );
    });
    wet.push(this.beside(start + width + size * 0.3, size), this.beside(start - size * 0.3, size));
    inside(c, wet, () => letters("#c0e1ee"));
  }

  /** Draws the letters one by one. `tidy` lines them up, which is how they look on a patch. */
  private drawLetters(c: Canvas, paint: (char: string) => void, { tidy = false, skipFirst = false } = {}) {
    const { size, time, index, motion } = this;
    const looseness = 1.3 * (tidy ? 0.2 : 1) * (0.5 + 0.5 * this.sway);
    c.font = displayFont(size);
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.lineJoin = "round";
    for (const glyph of this.glyphs) {
      if (glyph.char === " " || (skipFirst && glyph.index === 0)) continue;
      const { x, y, angle } = this.spot(this.start + glyph.x);
      const loose = looseLetters[(glyph.index * 2 + index * 5) % looseLetters.length];
      // A ripple passes through the word, so neighbors never move as one block.
      const ripple = time * 1.5 - glyph.index * 0.75 + index * 2;
      c.save();
      c.translate(x, y);
      c.rotate(angle + loose.turn * looseness + 0.045 * motion * Math.cos(ripple));
      c.translate(0, size * (0.33 + loose.drop * looseness + 0.045 * motion * Math.sin(ripple)));
      if (this.age !== null) {
        const scale = Math.max(0.001, pop((this.age - glyph.index * 0.045) / 0.4));
        c.scale(scale, scale);
      }
      paint(glyph.char);
      c.restore();
    }
  }

  /** Two ripples travel outward from the word and thin away. They never close into an outline. */
  private drawRipples(c: Canvas) {
    const { size, time, index, age } = this;
    const turn = looseLetters[(index * 2 + 1) % looseLetters.length].turn * 160;
    const strength = age === null ? 1 : clamp01(age * 1.5);
    for (const offset of [0, 0.5]) {
      const t = (time / 4.6 + offset + index * 0.37 + 0.18) % 1;
      const width = size * 0.17 * Math.sin(Math.PI * t) ** 0.7 * strength;
      this.ripple(c, 22 + turn, 158 + turn, 0.1 + t * 0.42, width);
      this.ripple(c, -62 + turn, 8 + turn, 0.12 + t * 0.42, width * 0.8);
      this.ripple(c, 196 + turn, 250 + turn, 0.08 + t * 0.34, width * 0.6);
    }
    if (age === null || age >= 0.9) return;
    // The rings it makes as it comes up
    for (const delay of [0, 0.22]) {
      const t = age / 0.9 - delay;
      if (t <= 0) continue;
      this.ripple(c, 5, 175, t * 0.8, size * 0.24 * (1 - t));
      this.ripple(c, 190, 350, t * 0.6, size * 0.18 * (1 - t));
    }
  }

  /** Part of a flattened ring around the word, between two angles. 0 is downstream and 90 is below. */
  private ripple(c: Canvas, from: number, to: number, distance: number, width: number) {
    const { size } = this;
    const flatten = (n: number) => Math.sign(n) * Math.abs(n) ** 0.62;
    const points = Array.from({ length: 23 }, (_, i) => {
      const angle = ((from + ((to - from) * i) / 22) * Math.PI) / 180;
      return this.beside(
        this.middle + (this.width / 2 + size * (0.22 + distance)) * flatten(Math.cos(angle)),
        size * (0.03 + (0.5 + distance * 0.8) * flatten(Math.sin(angle))),
      );
    });
    brush(c, points, width, water.mid, 0.5, 0.5);
  }

  /** A drop that lies along the current, with its tail upstream. */
  private patch(grow = 0) {
    const { size, start, width, gap } = this;
    const tail = Math.min(size * 1.3, gap * 0.55);
    const cap = size * 0.95 + grow;
    const from = start - tail - grow * 2;
    const to = start + width + size * 0.46 + grow;
    const upper: Point[] = [];
    const lower: Point[] = [];
    for (let i = 0; i <= 90; i++) {
      const at = from + (to - from) * (1 - (1 - i / 90) ** 1.6);
      const swell = Math.min(1, (at - from) / (tail + size * 0.75));
      const end = Math.min(1, (to - at) / cap);
      const height =
        Math.sin((swell * Math.PI) / 2) ** 1.25 *
        Math.sqrt(1 - (1 - end) ** 2) *
        (1 + 0.07 * Math.sin(((at - from) / (to - from)) * Math.PI));
      const dip = (1 - swell) ** 2 * size * 0.3;
      upper.push(this.beside(at, dip - (size * 0.72 + grow) * height));
      lower.push(this.beside(at, dip + (size * 0.76 + grow) * height));
    }
    return [...upper, ...lower.reverse()];
  }

  private drawPatch(c: Canvas, color: string, underside: string, shine: string | null, cutOut: boolean) {
    const { size, start, width } = this;
    const patch = this.patch();
    fill(c, patch, underside);
    inside(c, patch, () => {
      c.translate(-size * 0.04, -size * 0.17);
      fill(c, patch, color);
    });
    if (shine) {
      const line = Array.from({ length: 9 }, (_, i) =>
        this.beside(start + width * (0.12 + i / 16), -size * 0.55),
      );
      brush(c, line, size * 0.09, shine, 0.3, 0.3);
    }
    const ink = (char: string) => {
      c.fillStyle = navy;
      c.fillText(char, 0, 0);
    };
    this.drawLetters(c, ink, { tidy: true, skipFirst: cutOut });
    if (!cutOut) return;
    const first = this.glyphs[0];
    const { x, y, angle } = this.spot(start + first.x - size * 0.08);
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.translate(0, size * 0.33);
    drawScrap(c, first, size, scraps.navy, 0.08, this.index);
    c.restore();
  }

  /** The part of the word that the sun has reached, moving with the current. */
  private sweep(part: number) {
    const { size } = this;
    const from = this.start - size * 1.4;
    const to = from + (this.width + size * 2.4) * part;
    const along = (i: number) => from + ((to - from) * i) / 12;
    const steps = Array.from({ length: 13 }, (_, i) => i);
    return [
      ...steps.map((i) => this.beside(along(i), -size * 1.6)),
      this.beside(to + size * 0.5, 0),
      ...steps.reverse().map((i) => this.beside(along(i), size * 1.6)),
    ];
  }
}

/** Spreads the words along the lane with equal gaps. */
export function floatWords(c: Canvas, texts: string[], { river, across, from, to, size, sway }: Lane) {
  const points = river.slices.map((slice) => river.onSlice(slice, across(slice)));
  const last = points.length - 1;
  const lengths = [0];
  for (let i = 1; i <= last; i++) {
    const [[ax, ay], [bx, by]] = [points[i - 1], points[i]];
    lengths.push(lengths[i - 1] + Math.hypot(bx - ax, by - ay));
  }
  const lane: LaneSpot = (distance) => {
    let i = 1;
    while (i < last && lengths[i] < distance) i++;
    const t = (distance - lengths[i - 1]) / (lengths[i] - lengths[i - 1]);
    const [[ax, ay], [bx, by]] = [points[i - 1], points[i]];
    const [before, after] = [points[Math.max(0, i - 4)], points[Math.min(last, i + 3)]];
    return {
      x: ax + (bx - ax) * t,
      y: ay + (by - ay) * t,
      angle: Math.atan2(after[1] - before[1], after[0] - before[0]),
    };
  };

  const distanceAt = (x: number) => lengths[Math.max(0, points.findIndex((point) => point[0] >= x))];
  const [start, end] = [distanceAt(from), distanceAt(to)];
  const sizeAt = (distance: number) => size((distance - start) / (end - start));
  const spellAt = (text: string, distance: number) =>
    spell(c, text, sizeAt(distance), { cutOut: "none", gap: 0.035 });

  // The words grow along the river, so the gap that fits them all is found by trying.
  let gap = 60;
  for (let round = 0; round < 40; round++) {
    let distance = start + gap / 2;
    for (const text of texts) distance += spellAt(text, distance).width + gap;
    gap += ((end - (distance - gap / 2)) / texts.length) * 0.8;
  }

  let distance = start + gap / 2;
  return texts.map((text, index) => {
    const { glyphs, width } = spellAt(text, distance);
    const { shift } = resting[index % resting.length];
    const word = new FloatingWord(
      text,
      index,
      sizeAt(distance),
      distance + shift * gap,
      width,
      gap,
      glyphs,
      lane,
      sway,
    );
    distance += width + gap;
    return word;
  });
}
