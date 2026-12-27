import { spline, type Canvas, type Point } from "@/lib/river/shapes";
import { add, cross, dot, eye, mix, place, seen, sun, unit, within, type Frame, type Vec } from "./space";

/** From its middle to its surface. It gets a direction, and returns the place there. */
type Form = (direction: Vec) => Vec;

/** Rows and columns of places on its surface. Small solids need fewer. */
type Grid = readonly [rows: number, columns: number];
const FINE: Grid = [24, 40];
export const COARSE: Grid = [14, 24];

/** Rounded forms like a head or a belly. The grid of places on it never changes, so it's worked out once. */
export class Solid {
  readonly places: Vec[] = [];
  readonly normals: Vec[] = [];

  /** `radii` are about how big it is. They tell which side of it faces the visitor. */
  constructor(
    readonly radii: Vec,
    readonly form: Form = ([x, y, z]) => [x * radii[0], y * radii[1], z * radii[2]],
    readonly grid: Grid = FINE,
  ) {
    const [rows, columns] = grid;
    for (let row = 0; row <= rows; row++) {
      for (let column = 0; column < columns; column++) {
        const down = (row / rows) * Math.PI;
        const around = (column / columns) * Math.PI * 2;
        const direction: Vec = [Math.sin(down) * Math.sin(around), Math.cos(down), Math.sin(down) * Math.cos(around)];
        this.places.push(form(direction));
        this.normals.push(this.normalAt(direction));
      }
    }
  }

  /** Something between two solids. `t` is how much of the other one it has. */
  blended(other: Solid, t: number): Solid {
    if (t < 0.01) return this;
    const between: Solid = Object.create(Solid.prototype);
    return Object.assign(between, {
      grid: this.grid,
      radii: mix(this.radii, other.radii, t),
      form: (direction: Vec) => mix(this.form(direction), other.form(direction), t),
      places: this.places.map((p, i) => mix(p, other.places[i], t)),
      normals: this.normals.map((n, i) => mix(n, other.normals[i], t)),
    });
  }

  private normalAt(direction: Vec): Vec {
    const side = unit(cross(Math.abs(direction[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], direction));
    const other = cross(direction, side);
    const at = (a: Vec, t: number) => this.form(unit(add(direction, a, t)));
    const step = (a: Vec) => add(at(a, 0.02), at(a, -0.02), -1);
    return unit(cross(step(side), step(other)));
  }
}

/** Something about every place on the grid. The parts where it's over 0 count. */
type Field = Float32Array;

const fieldOf = (vectors: Vec[], value: (v: Vec) => number): Field => Float32Array.from(vectors, value);

/** Every place has three lines to its neighbors: to the right, down, and across. */
const [RIGHT, DOWN, ACROSS] = [0, 1, 2];

/**
 * The outlines of the part where all the fields are over 0. It runs for every solid in every frame, so it only looks
 * closely at the squares of the grid that an outline crosses.
 */
function outlines([rows, columns]: Grid, points: Point[], fields: Field[]): Point[][] {
  const count = points.length;
  const inside = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    inside[i] = 1;
    for (const field of fields) if (field[i] <= 0) inside[i] = 0;
  }
  const crossings: (Point | undefined)[] = new Array(count * 3);
  const next = new Int32Array(count * 3).fill(-1);
  const starts: number[] = [];

  /** Where the outline crosses the line between a place inside and one outside */
  const crossing = (line: number, a: number, b: number) => {
    if (!crossings[line]) {
      const [from, to] = inside[a] ? [a, b] : [b, a];
      let t = 1;
      for (const field of fields) if (field[to] <= 0) t = Math.min(t, field[from] / (field[from] - field[to]));
      crossings[line] = [
        points[from][0] + (points[to][0] - points[from][0]) * t,
        points[from][1] + (points[to][1] - points[from][1]) * t,
      ];
    }
    return line;
  };
  const triangle = (a: number, ab: number, b: number, bc: number, c: number, ca: number) => {
    const sum = inside[a] + inside[b] + inside[c];
    if (sum === 0 || sum === 3) return;
    let enter = -1;
    let leave = -1;
    if (inside[a] > inside[b]) leave = crossing(ab, a, b);
    if (inside[a] < inside[b]) enter = crossing(ab, a, b);
    if (inside[b] > inside[c]) leave = crossing(bc, b, c);
    if (inside[b] < inside[c]) enter = crossing(bc, b, c);
    if (inside[c] > inside[a]) leave = crossing(ca, c, a);
    if (inside[c] < inside[a]) enter = crossing(ca, c, a);
    next[leave] = enter;
    starts.push(leave);
  };
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const a = row * columns + column;
      const b = row * columns + ((column + 1) % columns);
      const [d, c] = [a + columns, b + columns];
      if (inside[a] === inside[b] && inside[b] === inside[c] && inside[c] === inside[d]) continue;
      triangle(a, a * 3 + DOWN, d, d * 3 + RIGHT, c, a * 3 + ACROSS);
      triangle(a, a * 3 + ACROSS, c, b * 3 + DOWN, b, a * 3 + RIGHT);
    }
  }
  const loops: Point[][] = [];
  for (const start of starts) {
    const loop: Point[] = [];
    for (let line = start; next[line] >= 0;) {
      loop.push(crossings[line]!);
      const following = next[line];
      next[line] = -1;
      line = following;
    }
    if (loop.length > 3) loops.push(loop);
  }
  return loops;
}

/** Starts one path that holds all the outlines. */
export function trace(c: Canvas, loops: Point[][], dx = 0, dy = 0) {
  c.beginPath();
  for (const loop of loops) {
    loop.forEach(([x, y], i) => (i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy)));
    c.closePath();
  }
}

export function fillAll(c: Canvas, loops: Point[][], color: string, dx = 0, dy = 0) {
  trace(c, loops, dx, dy);
  c.fillStyle = color;
  c.fill();
}

export function clipped(c: Canvas, loops: Point[][], draw: () => void) {
  c.save();
  trace(c, loops);
  c.clip();
  draw();
  c.restore();
}

/** Places on a solid, told as a drawing of its front. It wraps around to the sides. */
export type Chart = (point: Point) => Vec;

/** A drawing as wide and as high as the solid. Beyond its edge, the drawing runs on around the back. */
export const chartOf =
  ([width, height]: [number, number]): Chart =>
  ([x, y]) => {
    const [a, b] = [x / width, -y / height];
    const out = Math.hypot(a, b);
    const angle = out < 0.85 ? Math.asin(out) : 1.016 + (out - 0.85) * 1.898;
    const flat = out ? Math.sin(angle) / out : 1;
    return [a * flat, b * flat, Math.cos(angle)];
  };

const TURN = Math.PI * 2;

/** A shape painted on a solid: directions from its middle, always running the same way around */
export type Patch = Vec[];

export function patchOf(directions: Vec[]): Patch {
  const all = directions.map(unit);
  const middle = unit(all.reduce((sum, v) => add(sum, v)));
  const area = all.reduce((sum, v, i) => sum + dot(cross(v, all[(i + 1) % all.length]), middle), 0);
  return area < 0 ? all.reverse() : all;
}

/** A solid at its place in space, seen by the visitor. Only what's out of the water shows. */
export class Shown {
  readonly points: Point[];
  readonly outline: Point[][];
  /** Where the water touches it, all the way around */
  readonly waterline: Point[][];
  private readonly facing: Field;
  private readonly dry: Field;
  private readonly lit: Field;
  /** The direction on it that faces the visitor */
  private readonly toEye: Vec;

  constructor(
    readonly solid: Solid,
    readonly frame: Frame,
    water = 0,
  ) {
    const spots = solid.places.map((p) => place(frame, p));
    const [view, light] = [within(frame, eye), within(frame, sun)];
    this.points = spots.map(seen);
    this.facing = fieldOf(solid.normals, (n) => dot(n, view));
    this.lit = fieldOf(solid.normals, (n) => dot(n, light));
    this.dry = fieldOf(spots, ([, y]) => y - water);
    this.outline = outlines(solid.grid, this.points, [this.facing, this.dry]);
    this.waterline = this.outline.length && this.dry.some((d) => d < 0) ? outlines(solid.grid, this.points, [this.dry]) : [];
    const { radii } = solid;
    this.toEye = unit([view[0] / radii[0], view[1] / radii[1], view[2] / radii[2]]);
  }

  get hidden() {
    return !this.outline.length;
  }

  /** How close it is to the visitor */
  get near() {
    return dot(this.frame.at, eye);
  }

  /** The part that's lighter than `from`, or darker than `to`. 1 faces the sun, and -1 faces away. */
  lighter(from: number) {
    return outlines(this.solid.grid, this.points, [this.facing, this.dry, this.lit.map((l) => l - from)]);
  }

  darker(to: number) {
    return outlines(this.solid.grid, this.points, [this.facing, this.dry, this.lit.map((l) => to - l)]);
  }

  /** How much a direction on it faces the visitor. Under 0 it's around the back. */
  faces(direction: Vec) {
    return dot(unit(direction), this.toEye);
  }

  at(direction: Vec): Point {
    return seen(place(this.frame, this.solid.form(unit(direction))));
  }

  /**
   * The part of a patch on its surface that faces the visitor. Where the patch goes on around the back, its outline
   * follows the edge of the solid, a little outside of it.
   */
  onto(patch: Patch): Point[][] {
    const { toEye } = this;
    const count = patch.length;
    const front = patch.map((u) => dot(u, toEye));
    if (front.every((f) => f <= 0)) return [];
    if (front.every((f) => f > 0)) return [patch.map((u) => this.at(u))];
    const across = unit(cross(Math.abs(toEye[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], toEye));
    const up = cross(toEye, across);
    const onEdge = (i: number) => {
      const j = (i + 1) % count;
      const u = mix(patch[i], patch[j], front[i] / (front[i] - front[j]));
      return Math.atan2(dot(u, up), dot(u, across));
    };
    const middle = seen(this.frame.at);
    const outside = (angle: number): Point => {
      const [x, y] = this.at(
        add(
          toEye,
          add(
            [0, 0, 0],
            add(
              [across[0] * Math.cos(angle), across[1] * Math.cos(angle), across[2] * Math.cos(angle)],
              up,
              Math.sin(angle),
            ),
          ),
          1000,
        ),
      );
      return [middle[0] + (x - middle[0]) * 1.12, middle[1] + (y - middle[1]) * 1.12];
    };
    /** Where it comes around from the back: the angle on the edge, and the first point in front */
    const entries = front.flatMap((f, i) =>
      f <= 0 && front[(i + 1) % count] > 0 ? [{ angle: onEdge(i), first: (i + 1) % count }] : [],
    );
    const loops: Point[][] = [];
    const left = new Set(entries);
    while (left.size) {
      const [begin] = left;
      const loop: Point[] = [];
      let entry = begin;
      do {
        left.delete(entry);
        loop.push(outside(entry.angle));
        let i = entry.first;
        for (; front[i] > 0; i = (i + 1) % count) loop.push(this.at(patch[i]));
        const exit = onEdge((i + count - 1) % count);
        // Around the edge, with the patch on the same side, to where it comes back
        const ahead = (angle: number) => (((angle - exit) % TURN) + TURN) % TURN;
        entry = entries.reduce((a, b) => (ahead(b.angle) < ahead(a.angle) ? b : a));
        for (let turn = 0; turn < ahead(entry.angle); turn += 0.12) loop.push(outside(exit + turn));
      } while (entry !== begin && left.has(entry));
      loops.push(loop);
    }
    return loops;
  }

  /** Draws on it as on a flat card that touches it at one point of the chart, in units of the chart. */
  card(c: Canvas, chart: Chart, [x, y]: Point, draw: () => void) {
    if (this.faces(chart([x, y])) < 0.05) return;
    const step = 6;
    const [ax, ay] = this.at(chart([x - step, y]));
    const [bx, by] = this.at(chart([x + step, y]));
    const [dx, dy] = this.at(chart([x, y - step]));
    const [ex, ey] = this.at(chart([x, y + step]));
    const [mx, my] = this.at(chart([x, y]));
    c.save();
    const s = 2 * step;
    c.transform((bx - ax) / s, (by - ay) / s, (ex - dx) / s, (ey - dy) / s, mx, my);
    draw();
    c.restore();
  }
}

export const curve = (points: number[][], steps = 8) => spline(points, steps);
