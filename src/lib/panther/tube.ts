import { spline, type Point } from "@/lib/river/shapes";
import { clockwise, type Pen } from "./pen";

/** One slice of a tube: its middle, half its width on either side, and the direction across it */
type Slice = { x: number; y: number; right: number; left: number; acrossX: number; acrossY: number };

export type Tube = Slice[];

/** A limb, a tail or a trunk: a smooth line of points, each with half the width it has there */
export function tube(points: [x: number, y: number, half: number][]): Tube {
  const line = spline(points, 9);
  const last = line.length - 1;
  const near = <T>(list: T[], i: number) => list[Math.max(0, Math.min(last, i))];
  const slices = line.map(([x, y, half], i) => {
    const [ax, ay] = near(line, i - 1);
    const [bx, by] = near(line, i + 1);
    const length = Math.hypot(bx - ax, by - ay) || 1;
    return { x, y, right: half, left: half, acrossX: (by - ay) / length, acrossY: -(bx - ax) / length };
  });

  // On the inside of a sharp bend the edge would cross itself, so it runs closer to the middle there.
  slices.forEach((slice, i) => {
    const [a, b] = [near(slices, i - 1), near(slices, i + 1)];
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const turn = ((b.acrossX - a.acrossX) * dx + (b.acrossY - a.acrossY) * dy) / (dx * dx + dy * dy || 1);
    if (turn < 0) slice.right = Math.min(slice.right, -0.8 / turn);
    if (turn > 0) slice.left = Math.min(slice.left, 0.8 / turn);
  });
  for (const side of ["right", "left"] as const) {
    const around = (values: number[], i: number) => values.slice(Math.max(0, i - 3), i + 4);
    const widths = slices.map((slice) => slice[side]);
    const lowest = widths.map((_, i) => Math.min(...around(widths, i)));
    slices.forEach((slice, i) => {
      const values = around(lowest, i);
      slice[side] = values.reduce((sum, value) => sum + value) / values.length;
    });
  }
  return slices;
}

/** A point on a slice, from its left edge (-1) to its right edge (1) */
function across({ x, y, left, right, acrossX, acrossY }: Slice, side: number): Point {
  const reach = (side < 0 ? left : right) * side;
  return [x + acrossX * reach, y + acrossY * reach];
}

export const outlineOf = (slices: Tube) =>
  clockwise([
    ...slices.map((slice) => across(slice, 1)),
    ...slices.map((slice) => across(slice, -1)).reverse(),
  ]);

type Band = {
  color: string;
  /** The side it starts from, and the side it reaches, each from -1 to 1 */
  from: number;
  to: number;
  /** The part of the tube it covers */
  start?: number;
  end?: number;
  /** How much of its length it takes to grow to its full width, and to thin out again */
  grow?: number;
  thin?: number;
};

/** A stripe of light or shade that follows the tube */
export function paintBand(pen: Pen, slices: Tube, { color, from, to, start = 0, end = 1, grow = 0.2, thin = 0.2 }: Band) {
  const fixed: Point[] = [];
  const reached: Point[] = [];
  slices.forEach((slice, i) => {
    const t = i / (slices.length - 1);
    if (t < start || t > end) return;
    const along = (t - start) / (end - start);
    const width = Math.min(1, grow ? along / grow : 1, thin ? (1 - along) / thin : 1) ** 0.7;
    fixed.push(across(slice, from));
    reached.push(across(slice, from + (to - from) * width));
  });
  pen.fill([...fixed, ...reached.reverse()], color);
}
