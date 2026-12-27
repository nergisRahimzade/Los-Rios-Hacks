import { water } from "@/lib/river/colors";
import type { Canvas, Point } from "@/lib/river/shapes";
import { brush, cut, fill, fur, leafy, rim } from "./pen";
import { seen, SIN, type Vec } from "./space";

const ring = (c: Canvas, [x, y]: Point, radius: number, width: number, color: string) => {
  c.beginPath();
  c.ellipse(x, y, radius, radius * SIN, 0, 0, Math.PI * 2);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
};

type Drop = { at: Vec; speed: Vec; size: number };
type Ring = { at: Vec; age: number; long: number; from: number; to: number; width: number };
type Sheet = { at: Vec; out: number; high: number; half: number; age: number; color: string };
type Heart = { at: Point; age: number; sway: number; size: number };
type Crumb = { at: Point; age: number; side: number };

const FALL = 1500;
const SHEET = 0.62;
const HEART = 1.5;
const CRUMB = 0.8;

const dropShape = cut([
  [0, -1.7, 1],
  [0.8, -0.2],
  [0.7, 0.7],
  [0, 1],
  [-0.7, 0.7],
  [-0.8, -0.2],
]);
const heartShape = cut([
  [0, 1, 1],
  [-0.72, 0.3],
  [-1, -0.28],
  [-0.72, -0.78],
  [-0.28, -0.76],
  [0, -0.42, 1],
  [0.28, -0.76],
  [0.72, -0.78],
  [1, -0.28],
  [0.72, 0.3],
]);

const scaled = (shape: Point[], x: number, y: number, size: number, turn = 0) =>
  shape.map(([a, b]): Point => [
    x + (a * Math.cos(turn) - b * Math.sin(turn)) * size,
    y + (a * Math.sin(turn) + b * Math.cos(turn)) * size,
  ]);

/** Everything around the beaver that moves by itself: rings, splashes, drops, crumbs and hearts */
export class Surroundings {
  private drops: Drop[] = [];
  private rings: Ring[] = [];
  private sheets: Sheet[] = [];
  private hearts: Heart[] = [];
  private crumbs: Crumb[] = [];
  private count = 0;

  /** Uneven on purpose, from 0 to 1 */
  private get chance() {
    return (++this.count * 0.61803) % 1;
  }

  clear() {
    this.drops = [];
    this.rings = [];
    this.sheets = [];
    this.hearts = [];
    this.crumbs = [];
  }

  /** `strength` is 1 for the biggest splash. `wide` is how far apart its two halves are. */
  splash([x, , z]: Vec, strength: number, wide: number) {
    for (const side of [-1, 1]) {
      for (const [inward, out, high, half, color] of [
        [0, 120, 150, 40, water.pale],
        [46, 62, 215, 34, water.foam],
        [84, 20, 130, 26, water.pale],
      ] as const) {
        this.sheets.push({
          at: [x + side * (wide - inward), 0, z],
          out: side * out * strength,
          high: high * strength,
          half: half * (0.5 + strength / 2),
          age: -inward / 1400,
          color,
        });
      }
      for (let i = 0; i < 8 * strength; i++) {
        this.drops.push({
          at: [x + side * (wide - 60 * this.chance), 10, z + 60 * (this.chance - 0.5)],
          speed: [
            side * (30 + 260 * this.chance),
            (420 + 440 * this.chance) * (0.5 + strength / 2),
            120 * (this.chance - 0.5),
          ],
          size: 7 + 8 * this.chance,
        });
      }
    }
    this.rings.push({ at: [x, 0, z], age: 0, long: 1.8, from: wide, to: wide + 260 * strength, width: 15 });
  }

  /** Drops that fly off its wet head */
  spray([x, y, z]: Vec, side: number) {
    this.drops.push({
      at: [x + side * 170, y + 120 * (this.chance - 0.4), z + 60],
      speed: [side * (260 + 300 * this.chance), 160 + 330 * this.chance, 80 * (this.chance - 0.5)],
      size: 6 + 7 * this.chance,
    });
  }

  ripple(at: Vec, from: number, to: number, width = 11) {
    this.rings.push({ at, age: 0, long: 2.4, from, to, width });
  }

  heart([x, y]: Point) {
    this.hearts.push({ at: [x, y], age: 0, sway: this.chance * 6, size: 19 + 11 * this.chance });
  }

  crumb(at: Point) {
    this.crumbs.push({ at, age: 0, side: this.count % 2 ? 1 : -1 });
    this.count++;
  }

  move(seconds: number) {
    for (const drop of this.drops) {
      drop.speed[1] -= FALL * seconds;
      drop.at = [
        drop.at[0] + drop.speed[0] * seconds,
        drop.at[1] + drop.speed[1] * seconds,
        drop.at[2] + drop.speed[2] * seconds,
      ];
      if (drop.at[1] < 0 && drop.size > 9)
        this.rings.push({ at: [drop.at[0], 0, drop.at[2]], age: 0, long: 0.7, from: 6, to: 44, width: 6 });
    }
    this.drops = this.drops.filter(({ at }) => at[1] > 0);
    for (const list of [this.rings, this.sheets, this.hearts, this.crumbs]) list.forEach((one) => (one.age += seconds));
    this.rings = this.rings.filter(({ age, long }) => age < long);
    this.sheets = this.sheets.filter(({ age }) => age < SHEET);
    this.hearts = this.hearts.filter(({ age }) => age < HEART);
    this.crumbs = this.crumbs.filter(({ age }) => age < CRUMB);
  }

  get busy() {
    return this.drops.length > 0 || this.sheets.length > 0;
  }

  /** On the water, behind the beaver */
  drawBehind(c: Canvas) {
    for (const { at, age, long, from, to, width } of this.rings) {
      const t = age / long;
      if (t > 0)
        ring(
          c,
          seen(at),
          from + (to - from) * (1 - (1 - t) ** 2),
          width * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.12)) ** 0.7 * (1 - t) ** 0.5,
          water.pale,
        );
    }
  }

  drawInFront(c: Canvas) {
    for (const { at, out, high, half, age, color } of this.sheets) {
      const t = age / SHEET;
      if (t <= 0) continue;
      const [x, y] = seen(at);
      const rise = Math.sin(Math.PI * t) ** 0.8;
      const [tipX, tipY] = [x + out * (0.4 + 0.6 * Math.min(1, t * 1.8)), y - high * rise];
      const wide = half * (0.5 + 0.5 * rise);
      const lean = tipX - x;
      fill(
        c,
        cut([
          [x - wide, y],
          [x - wide * 0.4 + lean * 0.3, y - high * rise * 0.55],
          [tipX, tipY, 1],
          [x + lean * 0.7 + wide * 0.6, y - high * rise * 0.5],
          [x + wide, y],
          [x, y + 16 * rise],
        ]),
        color,
      );
    }
    for (const { at, speed, size } of this.drops) {
      const [x, y] = seen(at);
      fill(c, scaled(dropShape, x, y, size, Math.atan2(speed[0], speed[1])), water.foam);
    }
    for (const {
      at: [x, y],
      age,
      side,
    } of this.crumbs) {
      const t = age / CRUMB;
      const size = 9 * Math.min(1, 6 * t) * Math.min(1, (1 - t) * 4);
      if (size > 0.5)
        fill(
          c,
          scaled(
            cut([
              [-1, 0, 1],
              [0, -0.6],
              [1, 0, 1],
              [0, 0.6],
            ]),
            x + side * (22 + 40 * t),
            y + 130 * t * t,
            size,
            side * (0.4 + t * 5),
          ),
          leafy.light,
        );
    }
    for (const {
      at: [x, y],
      age,
      sway,
      size,
    } of this.hearts) {
      const t = age / HEART;
      const grown = size * Math.min(1, t * 7) * Math.min(1, (1 - t) * 5);
      if (grown < 1) continue;
      const shape = scaled(heartShape, x + 16 * Math.sin(sway + t * 5), y - 150 * t, grown, 0.2 * Math.sin(sway + t * 5));
      rim(c, shape, 5);
      fill(c, shape, fur.red);
    }
  }
}

/** The lower edge of a loop, from its left end to its right end */
function lowerEdge(loop: Point[]): Point[] {
  const at = (best: (a: number, b: number) => boolean) =>
    loop.reduce((most, [x], i) => (best(x, loop[most][0]) ? i : most), 0);
  const [left, right] = [at((a, b) => a < b), at((a, b) => a > b)];
  const walk = (from: number, to: number) => {
    const points: Point[] = [];
    for (let i = from; i !== to; i = (i + 1) % loop.length) points.push(loop[i]);
    return [...points, loop[to]];
  };
  const [one, other] = [walk(left, right), walk(right, left).reverse()];
  const height = (points: Point[]) => points.reduce((sum, [, y]) => sum + y, 0) / points.length;
  return height(one) > height(other) ? one : other;
}

/** Its shadow, and the water that it pushes aside */
export function drawCollar(c: Canvas, loops: Point[][]) {
  const path = (dx = 0, dy = 0) => {
    c.beginPath();
    for (const loop of loops) {
      loop.forEach(([x, y], i) => (i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy)));
      c.closePath();
    }
  };
  c.lineJoin = "round";
  for (const [width, color] of [
    [62, water.pale],
    [42, water.mid],
  ] as const) {
    path(-3, 7);
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
    c.fillStyle = color;
    c.fill();
  }
}

/** The edge of the water where it closes in front of a part */
export function drawFoam(c: Canvas, loop: Point[]) {
  const edge = lowerEdge(loop);
  if (edge.length < 3) return;
  const [first, last] = [edge[0], edge[edge.length - 1]];
  const wide = last[0] - first[0];
  const thick = Math.min(1, 0.35 + wide / 420);
  const some: Point[] = [[first[0] - 11, first[1] - 7], ...edge.filter((_, i) => i % 3 === 0), [last[0] + 11, last[1] - 7]];
  brush(
    c,
    some.map(([x, y]): Point => [x, y + 7 * thick]),
    26 * thick,
    water.mid,
    0.02,
    0.02,
  );
  brush(
    c,
    some.map(([x, y]): Point => [x, y]),
    9 * thick,
    water.pale,
    0.2,
    0.2,
  );
}
