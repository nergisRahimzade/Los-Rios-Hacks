import { brush, fill, inside, spline, type Canvas, type Point } from "@/lib/river/shapes";
import { Dice, TURN } from "./ink";
import type { Tones } from "./smears";

type Range = [from: number, to: number];

/** A rounded mass with a lumpy edge, like a clump of leaves. `floor` cuts its bottom off flat, as a part of its height. */
function clump(dice: Dice, x: number, y: number, halfWidth: number, halfHeight: number, bumps: number, floor = 1.2): Point[] {
  const start = dice.roll(0, TURN);
  const corners = Array.from({ length: bumps }, (_, i): Point => {
    const angle = start + ((i + dice.roll(-0.25, 0.25)) / bumps) * TURN;
    const reach = dice.roll(0.88, 1.08);
    return [x + Math.cos(angle) * halfWidth * reach, y + Math.min(floor, Math.sin(angle) * reach) * halfHeight];
  });
  return corners.flatMap(([ax, ay], i) => {
    const [bx, by] = corners[(i + 1) % bumps];
    const swell = dice.roll(0.36, 0.52);
    const [mx, my] = [(ax + bx) / 2 + (by - ay) * swell, (ay + by) / 2 - (bx - ax) * swell];
    return Array.from({ length: 9 }, (_, step): Point => {
      const t = step / 9;
      const mix = (a: number, m: number, b: number) => (1 - t) ** 2 * a + 2 * t * (1 - t) * m + t * t * b;
      return [mix(ax, mx, bx), mix(ay, my, by)];
    });
  });
}

/** The leaves of a tree: a mass in the shade, with lit clumps on top of it */
export function drawCrown(c: Canvas, dice: Dice, [left, right]: Range, [top, bottom]: Range, [lit, shade, bright = lit]: Tones) {
  const [x, y] = [(left + right) / 2, (top + bottom) / 2];
  const [halfWidth, halfHeight] = [(right - left) / 2, (bottom - top) / 2];
  const bumps = Math.round(9 + halfWidth / 22);
  const mass = clump(dice, x, y, halfWidth, halfHeight * 0.92, bumps, 0.72);
  fill(c, mass, shade);
  inside(c, mass, () => {
    const count = Math.max(3, Math.round(halfWidth / 34));
    for (let i = 0; i < count; i++) {
      const across = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      const size = halfWidth * dice.roll(0.42, 0.56) * (1 - 0.25 * Math.abs(across));
      const level = y - halfHeight * (0.42 - 0.34 * across ** 2) + dice.roll(-0.06, 0.06) * halfHeight;
      fill(c, clump(dice, x + across * halfWidth * 0.68, level, size, halfHeight * 0.5, 8), lit);
    }
    for (const [across, up] of [[-0.36, 0.6], [0.3, 0.66], [0.02, 0.28]]) {
      fill(c, clump(dice, x + across * halfWidth, y - up * halfHeight, halfWidth * 0.2, halfHeight * 0.15, 6), bright);
    }
  });
}

/** A row of bushes with its feet out of sight */
export function drawBushes(c: Canvas, dice: Dice, [left, right]: Range, [top, bottom]: Range, [lit, shade, bright = lit]: Tones) {
  const height = bottom - top;
  const size = height * 0.62;
  const count = Math.max(2, Math.round((right - left) / (size * 1.25)));
  const spots = Array.from({ length: count }, (_, i) => ({
    x: left + ((i + 0.5) / count) * (right - left) + dice.roll(-0.15, 0.15) * size,
    y: top + size * dice.roll(0.75, 1.15),
    size: size * dice.roll(0.85, 1.15),
  }));
  fill(c, [[left - size * 0.4, bottom], [left, top + size], [right, top + size], [right + size * 0.4, bottom]], shade);
  for (const { x, y, size } of spots) {
    const bush = clump(dice, x, y, size, size * 0.85, 10);
    fill(c, bush, shade);
    inside(c, bush, () => {
      fill(c, clump(dice, x - size * 0.08, y - size * 0.3, size * 0.82, size * 0.56, 9), lit);
      fill(c, clump(dice, x - size * 0.2, y - size * 0.52, size * 0.34, size * 0.2, 6), bright);
    });
  }
}

/** A tree trunk, from the top down, with its front in the shade and a few lines of bark */
export function drawTrunk(c: Canvas, dice: Dice, points: Point[], [topWidth, bottomWidth]: Range, [lit, shade]: Tones) {
  const line = spline(points, 12) as Point[];
  const last = line.length - 1;
  // It spreads out where the roots begin.
  const half = (i: number) => (topWidth + ((bottomWidth - topWidth) * i) / last) / 2 + bottomWidth * 0.28 * Math.max(0, i / last - 0.82) * 5;
  const edge = (side: number) => line.map(([x, y], i): Point => [x + side * half(i), y]);
  fill(c, [...edge(-1), ...edge(1).reverse()], lit);
  fill(c, [...edge(-1), ...line.map(([x, y], i): Point => [x - half(i) * (0.18 + 0.12 * Math.sin(i * 0.55)), y]).reverse()], shade);
  for (let i = 0; i < 3 && bottomWidth > 30; i++) {
    const from = Math.round(last * (0.2 + i * 0.24 + dice.roll(0, 0.06)));
    const across = dice.roll(0.15, 0.55);
    const mark = [0, 4, 8].map((step): Point => {
      const at = Math.min(last, from + step);
      return [line[at][0] + half(at) * across, line[at][1]];
    });
    brush(c, mark, topWidth * 0.12, shade, 0.4, 0.5);
  }
}

/** A boulder with one side toward the sun. `x` is its middle, and `y` the ground. */
export function drawBoulder(c: Canvas, dice: Dice, x: number, y: number, width: number, height: number, [lit, shade]: Tones) {
  const spot = (across: number, up: number): Point => [
    x + (across + dice.roll(-0.035, 0.035)) * width,
    y - (up + dice.roll(-0.035, 0.035)) * height,
  ];
  const corners = [spot(-0.5, 0), spot(-0.48, 0.5), spot(-0.28, 0.9), spot(0.06, 1), spot(0.36, 0.84), spot(0.49, 0.44), spot(0.5, 0)];
  // The corners are worn off a little.
  const outline = corners.flatMap(([px, py], i) => {
    const toward = ([qx, qy]: Point, t: number): Point => [px + (qx - px) * t, py + (qy - py) * t];
    const [before, after] = [corners[(i + corners.length - 1) % corners.length], corners[(i + 1) % corners.length]];
    return [toward(before, 0.14), toward(before, 0.04), toward(after, 0.04), toward(after, 0.14)];
  });
  fill(c, outline, shade);
  const face: Point[] = [[-0.34, 1.3], [-0.25, 0.8], [-0.03, 0.62], [0.1, 0.34], [0.06, -0.2], [0.8, -0.2], [0.8, 1.3]];
  inside(c, outline, () => fill(c, face.map(([across, up]): Point => [x + across * width, y - up * height]), lit));
}

/** A few blades of grass that grow from one spot */
export function drawTuft(c: Canvas, dice: Dice, x: number, y: number, height: number, [lit, shade]: Tones) {
  for (let i = 0; i < 6; i++) {
    const lean = i / 5 - 0.5;
    const tip = height * dice.roll(0.75, 1.05) * (1 - Math.abs(lean) * 0.5);
    const blade: Point[] = [[x + lean * height * 0.5, y], [x + lean * height * 0.8, y - tip * 0.55], [x + lean * height * 1.6, y - tip]];
    brush(c, blade, height * 0.15, i % 2 ? shade : lit, 0, 0.95);
  }
}
