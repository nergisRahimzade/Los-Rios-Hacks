import { bank, water } from "./colors";
import { brush, fill, inside, spline, type Canvas, type Point } from "./shapes";

/** One slice across a river. `along` counts the distance from the spring in river widths. */
export type Slice = { left: Point; right: Point; width: number; along: number };

/** A river's two banks, given as pairs of points from the spring to the end: left x, y, right x, y. */
export class River {
  readonly slices: Slice[] = [];

  constructor(pairs: number[][]) {
    let along = 0;
    let previous: Point | null = null;
    for (const [ax, ay, bx, by] of spline(pairs, 40)) {
      const middle: Point = [(ax + bx) / 2, (ay + by) / 2];
      const width = Math.hypot(ax - bx, ay - by);
      if (previous) {
        along += Math.hypot(middle[0] - previous[0], middle[1] - previous[1]) / Math.max(12, width);
      }
      previous = middle;
      this.slices.push({ left: [ax, ay], right: [bx, by], width, along });
    }
  }

  get length() {
    return this.slices[this.slices.length - 1].along;
  }

  /** `across` runs from the left bank (0) to the right bank (1). */
  onSlice({ left, right }: Slice, across: number): Point {
    return [left[0] + (right[0] - left[0]) * across, left[1] + (right[1] - left[1]) * across];
  }

  at(along: number, across: number): Point {
    let low = 0;
    let high = this.slices.length - 1;
    const target = Math.max(0, Math.min(this.length, along));
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (this.slices[middle].along <= target) low = middle;
      else high = middle;
    }
    const [a, b] = [this.slices[low], this.slices[high]];
    const t = (target - a.along) / (b.along - a.along || 1);
    const [p, q] = [this.onSlice(a, across), this.onSlice(b, across)];
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  }

  /** The whole river, with each bank moved outward by a distance. */
  outline(growLeft: (slice: Slice) => number, growRight: (slice: Slice) => number) {
    const leftBank: Point[] = [];
    const rightBank: Point[] = [];
    for (const slice of this.slices) {
      const { left, right, width } = slice;
      const [ux, uy] = [(right[0] - left[0]) / width, (right[1] - left[1]) / width];
      const [l, r] = [growLeft(slice), growRight(slice)];
      leftBank.push([left[0] - ux * l, left[1] - uy * l]);
      rightBank.push([right[0] + ux * r, right[1] + uy * r]);
    }
    return [...leftBank, ...rightBank.reverse()];
  }

  /** Where along the river a spot on the page lies. */
  nearest(x: number, y: number) {
    let best = { distance: Infinity, along: 0 };
    for (const slice of this.slices) {
      for (const across of [0, 0.5, 1]) {
        const [px, py] = this.onSlice(slice, across);
        const distance = Math.hypot(px - x, py - y);
        if (distance < best.distance) best = { distance, along: slice.along };
      }
    }
    return best.along;
  }
}

/** A value that changes along the river, as [distance along, value] steps. */
export type Along = number | [along: number, value: number][];

function valueAt(steps: Along, along: number) {
  if (typeof steps === "number") return steps;
  if (along <= steps[0][0]) return steps[0][1];
  for (let i = 1; i < steps.length; i++) {
    const [[from, a], [to, b]] = [steps[i - 1], steps[i]];
    if (along > to) continue;
    const t = (along - from) / (to - from);
    return a + (b - a) * t * t * (3 - 2 * t);
  }
  return steps[steps.length - 1][1];
}

/** A band of one color that follows the river. */
export type Ribbon = {
  color: "deep" | "pale";
  from: number;
  to: number;
  /** Where its middle runs, from the left bank (0) to the right bank (1) */
  across: Along;
  /** Half its width, as a part of the river's width */
  half: Along;
  /** How far it takes to swell from its start, and to thin out at its end */
  swell?: number;
  point?: number;
  /** Makes each ribbon sway in its own rhythm. */
  phase: number;
  /** The stretch with a slim, darker current line along its lower edge */
  line?: [from: number, to: number];
};

export type RiverLook = {
  ribbons: Ribbon[];
  /** Width of the sand along the banks. 1 is normal. */
  sand?: number;
  sandColors?: { lit: string; shade: string };
};

/** Small, uneven swings that make an edge look drawn by hand. */
export const byHand = (along: number, phase: number) =>
  0.55 * Math.sin(along * 2.3 + phase) +
  0.3 * Math.sin(along * 5.1 + phase * 2.7) +
  0.15 * Math.sin(along * 11.3 + phase * 1.3);

const scaleOf = ({ width }: Slice) => Math.max(0.22, Math.min(1.25, width / 230));

/** The edge of the water, or of its bed. */
export function waterline(river: River, extra = 0) {
  const uneven = (phase: number) => (slice: Slice) =>
    scaleOf(slice) * 2.6 * byHand(slice.along * 1.6, phase) + extra;
  return river.outline(uneven(1), uneven(4));
}

/** The outer edge of the sand, or of its shaded side. */
export function sandline(river: River, width: number) {
  const wobble = (phase: number) => (slice: Slice) =>
    width *
    scaleOf(slice) *
    (1 + 0.42 * Math.sin(slice.along * 4.1 + phase) + 0.25 * Math.sin(slice.along * 9.7 + phase * 2));
  return river.outline(wobble(1), wobble(4));
}

export const SAND = { shade: 24, lit: 17 };

export function drawBanks(c: Canvas, river: River, { sand = 1, sandColors = bank }: RiverLook) {
  fill(c, sandline(river, SAND.shade * sand), sandColors.shade);
  fill(c, sandline(river, SAND.lit * sand), sandColors.lit);
}

/** `time` is in seconds. The ribbons' edges travel downstream with it. */
export function drawRibbon(c: Canvas, river: River, ribbon: Ribbon, time: number, color = water[ribbon.color]) {
  const { from, to, swell, point, phase } = ribbon;
  const strength = Math.min(1, time / 3);
  const upper: Point[] = [];
  const lower: Point[] = [];
  for (let i = 0; i <= 150; i++) {
    const along = from + ((to - from) * i) / 150;
    const middle =
      valueAt(ribbon.across, along) + strength * 0.022 * Math.sin(along * 2.1 - time * 0.75 + phase);
    let half =
      valueAt(ribbon.half, along) *
      (1 + strength * 0.13 * Math.sin(along * 3.3 - time * 1.05 + phase * 2));
    if (swell) half *= Math.min(1, (along - from) / swell) ** 0.85;
    if (point) half *= Math.min(1, (to - along) / point) ** 0.8;
    upper.push(river.at(along, middle - half * (1 + 0.1 * byHand(along, phase))));
    lower.push(river.at(along, middle + half * (1 + 0.1 * byHand(along, phase + 2))));
  }
  fill(c, [...upper, ...lower.reverse()], color);
}

/** What runs inside the water: the ribbons, and the slim lines along their edges */
export function drawCurrents(c: Canvas, river: River, ribbons: Ribbon[], time: number) {
  for (const ribbon of ribbons) drawRibbon(c, river, ribbon, time);
  for (const { line, across, half } of ribbons) {
    if (!line) continue;
    const points = Array.from({ length: 25 }, (_, i) => {
      const along = line[0] + ((line[1] - line[0]) * i) / 24;
      return river.at(along, valueAt(across, along) + valueAt(half, along));
    });
    brush(c, points, 3, water.current, 0.6, 0.4);
  }
}

export function drawRiver(c: Canvas, river: River, look: RiverLook, time: number) {
  drawBanks(c, river, look);
  fill(c, waterline(river, 1.6), water.shoreline);
  const edge = waterline(river);
  fill(c, edge, water.mid);
  inside(c, edge, () => drawCurrents(c, river, look.ribbons, time));
}
