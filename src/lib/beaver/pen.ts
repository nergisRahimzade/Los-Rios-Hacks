import { brush, fill, inside, spline, type Canvas, type Point } from "@/lib/river/shapes";
import { rounded } from "@/lib/panther/pen";

/** The colors of American River College, and a leaf */
export const fur = {
  navy: "#1d4674",
  shade: "#12305a",
  light: "#336a9c",
  darkest: "#0f2547",
  iris: "#2f5f95",
  shine: "#5d86ad",
  white: "#fff9ee",
  whiteShade: "#dfe3ea",
  rim: "#fff6e6",
  red: "#c3303f",
  redShade: "#9b2240",
  whiskers: "#c9a7a0",
};

export const leafy = { light: "#93b77f", shade: "#6fa57d", vein: "#3d7a6c" };

/** A point of an outline. With a third value the outline has a corner there, and it's smooth everywhere else. */
export type Mark = [x: number, y: number, corner?: 1];

/** A closed outline through the marks */
export function cut(marks: Mark[]): Point[] {
  const parts: Point[][] = [];
  let part: Point[] = [];
  for (const [x, y, corner] of [...marks, marks[0]]) {
    part.push([x, y]);
    if (corner && part.length > 1) {
      parts.push(part);
      part = [[x, y]];
    }
  }
  if (!parts.length) return rounded(marks.map(([x, y]) => [x, y]), 10);
  if (part.length > 1) parts.push(part);
  return parts.flatMap((points) => (points.length > 2 ? (spline(points, 10) as Point[]) : points));
}

/** The right half of an outline, from top to bottom, and its mirror image */
export const bothHalves = (half: Mark[]) =>
  cut([
    ...half,
    ...[...half]
      .reverse()
      .filter(([x]) => x !== 0)
      .map(([x, y, corner]): Mark => (corner ? [-x, y, corner] : [-x, y])),
  ]);

/** Outlines a shape with an even line around it. Fill the shape afterwards. */
export function rim(c: Canvas, points: Point[], width = 9, color = fur.rim) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.lineJoin = "round";
  c.lineWidth = width * 2;
  c.strokeStyle = color;
  c.stroke();
}

/** Draws the same thing on the right and mirrored on the left. `side` is 1 or -1. */
export function onBothSides(c: Canvas, draw: (side: 1 | -1) => void) {
  for (const side of [1, -1] as const) {
    c.save();
    c.scale(side, 1);
    draw(side);
    c.restore();
  }
}

export { brush, fill, inside };
