import { clamp01, type Point } from "@/lib/river/shapes";

const DEGREE = Math.PI / 180;
export const mixed = (a: number, b: number, t: number) => a + (b - a) * t;

/** The spot the hawk turns around, in the pixels of the sketch. */
export const SHOULDER: Point = [365, 262];

/**
 * The hawk from one angle. `turn` 0 flies straight at the viewer, and 1 is the side view of the sketch.
 * Spots on it are measured from the shoulder: forward, up, and out toward the side the sketch shows.
 */
export class View {
  readonly sin: number;
  readonly cos: number;
  /** How far the nose points up */
  readonly pitch: number;
  constructor(readonly turn: number) {
    this.sin = Math.sin(turn * 90 * DEGREE);
    this.cos = Math.cos(turn * 90 * DEGREE);
    const t = clamp01(turn);
    this.pitch = (23 * (1 - t * t) + 7 * Math.sin(t * Math.PI)) * DEGREE;
  }
  /** How steeply the body slants down behind the head on screen, compared with the sketch */
  get slant() {
    return Math.atan2(Math.sin(this.pitch), Math.max(0.35, this.sin) * Math.cos(this.pitch));
  }
  project(forward: number, up: number, out: number): Point {
    const ahead = forward * Math.cos(this.pitch) - up * Math.sin(this.pitch);
    const rise = forward * Math.sin(this.pitch) + up * Math.cos(this.pitch);
    const near = ahead * this.cos + out * this.sin;
    const grow = 1 + (near / 1500) * (1 - this.turn);
    return [SHOULDER[0] + (out * this.cos - ahead * this.sin) * grow, SHOULDER[1] - rise * grow];
  }
  /** How far a direction, given like a spot, points at the viewer. */
  facing(forward: number, up: number, out: number) {
    return (forward * Math.cos(this.pitch) - up * Math.sin(this.pitch)) * this.cos + out * this.sin;
  }
}
