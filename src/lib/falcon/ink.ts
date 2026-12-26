import type { Canvas } from "@/lib/river/shapes";

export const TURN = Math.PI * 2;
export const mixed = (a: number, b: number, t: number) => a + (b - a) * t;

/** How far `value` has come from one end to the other, 0 to 1, starting and stopping softly */
export function eased(from: number, to: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** Chance that falls the same way every time, so the drawing never changes. */
export class Dice {
  private state: number;
  constructor(seed: number) {
    this.state = seed * 7919 + 13;
  }
  roll(from = 0, to = 1) {
    this.state = (this.state * 1664525 + 1013904223) % 4294967296;
    return from + (this.state / 4294967296) * (to - from);
  }
}

const channels = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));

/** A color between two others. All of them are written like #365ca6. */
export function blend(from: string, to: string, t: number) {
  const target = channels(to);
  const parts = channels(from).map((value, i) => Math.round(mixed(value, target[i], t)));
  return `#${parts.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

/** The colors of the Folsom Lake College falcon */
export const plumage = {
  black: "#20223c",
  soft: "#343a5e",
  deep: "#2b628c",
  blue: "#3f8db2",
  light: "#8fc7da",
  cream: "#fff6e6",
  creamShade: "#d3cfdc",
};

/** A pointed streak, like something seen from a fast flight. `lean` is where along it the streak is thickest. */
export function sliver(c: Canvas, x: number, y: number, length: number, half: number, color: string, lean = 0.35) {
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + length * lean, y - half, x + length, y);
  c.quadraticCurveTo(x + length * lean, y + half, x, y);
  c.fillStyle = color;
  c.fill();
}

/** Starts a closed outline through the points. Only the first two numbers of each one count. */
export function trace(c: Canvas, points: number[][]) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

export function paint(c: Canvas, points: number[][], color: string) {
  trace(c, points);
  c.fillStyle = color;
  c.fill();
}

/** A shape grown by `width` on every side */
export function paintEdge(c: Canvas, points: number[][], width: number, color: string) {
  paint(c, points, color);
  c.lineWidth = width * 2;
  c.strokeStyle = color;
  c.stroke();
}
