import { byHand } from "./river";
import { fill, smooth, spline, type Canvas, type Point } from "./shapes";

/** Where a stream runs: its middle, and half its width there */
export type Course = [x: number, y: number, half: number][];

type Look = {
  color: string;
  /** Makes each stream sway in its own rhythm. */
  phase: number;
  /** The part of its length it takes to swell from its start, and to thin out at its end. 0 leaves the end open. */
  swell?: number;
  point?: number;
};

/** Units between the slivers that drift along a stream */
const GAP = 230;

/** A long band of one color, seen from the side. Its edges travel with the water, like those of the hero's ribbons. */
export class Stream {
  private readonly slices: { x: number; y: number; half: number; acrossX: number; acrossY: number; t: number }[];
  /** Units from its start to every slice */
  private readonly distances: number[] = [];
  readonly top: number;
  readonly bottom: number;

  constructor(course: Course, private readonly look: Look) {
    const { swell = 0, point = 0 } = look;
    const line = spline(course, 16);
    const last = line.length - 1;
    let distance = 0;
    this.slices = line.map(([x, y, half], i) => {
      const [ax, ay] = line[Math.max(0, i - 1)];
      const [bx, by] = line[Math.min(last, i + 1)];
      const length = Math.hypot(bx - ax, by - ay) || 1;
      const t = i / last;
      if (i) distance += Math.hypot(x - ax, y - ay);
      this.distances.push(distance);
      const taper = (swell ? Math.min(1, t / swell) ** 0.85 : 1) * (point ? Math.min(1, (1 - t) / point) ** 0.8 : 1);
      return { x, y, half: half * taper, acrossX: (by - ay) / length, acrossY: -(bx - ax) / length, t };
    });
    this.top = Math.min(...line.map(([, y, half]) => y - half)) - 20;
    this.bottom = Math.max(...line.map(([, y, half]) => y + half)) + 20;
  }

  draw(c: Canvas, time: number) {
    const { color, phase } = this.look;
    const upper: Point[] = [];
    const lower: Point[] = [];
    for (const { x, y, half, acrossX, acrossY, t } of this.slices) {
      const along = t * 5;
      const sway = 7 * Math.sin(along * 2.1 - time * 0.75 + phase) * Math.min(1, half / 24);
      const width = half * (1 + 0.12 * Math.sin(along * 3.3 - time * 1.05 + phase * 2));
      const up = sway + width * (1 + 0.1 * byHand(along, phase));
      const down = sway - width * (1 + 0.1 * byHand(along, phase + 2));
      upper.push([x + acrossX * up, y + acrossY * up]);
      lower.push([x + acrossX * down, y + acrossY * down]);
    }
    fill(c, [...upper, ...lower.reverse()], color);
  }

  /** Slim slivers that drift along inside the stream. `run` is how far they have come, in units. */
  drawSlivers(c: Canvas, run: number, colors: string[]) {
    const length = this.distances[this.distances.length - 1];
    const count = Math.ceil((length + 300) / GAP);
    for (let i = 0; i < count; i++) {
      const uneven = (i * 0.618 + this.look.phase * 0.37) % 1;
      const start = ((i * GAP + uneven * 90 + run) % (count * GAP)) - 260;
      const upper: Point[] = [];
      const lower: Point[] = [];
      for (let step = 0; step <= 12; step++) {
        const t = step / 12;
        const distance = start + (130 + 130 * uneven) * t;
        if (distance < 0 || distance > length) continue;
        const { x, y, half, acrossX, acrossY } = this.sliceAt(distance);
        const ends = smooth(distance / 90) * smooth((length - distance) / 90);
        const thick = Math.min(5.5, half * 0.16) * Math.sin(Math.PI * t) ** 0.8 * ends;
        const middle = (uneven - 0.5) * 1.1 * half;
        upper.push([x + acrossX * (middle + thick), y + acrossY * (middle + thick)]);
        lower.push([x + acrossX * (middle - thick), y + acrossY * (middle - thick)]);
      }
      if (upper.length > 2) fill(c, [...upper, ...lower.reverse()], colors[i % colors.length]);
    }
  }

  private sliceAt(distance: number) {
    const { distances, slices } = this;
    let low = 0;
    let high = distances.length - 1;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (distances[middle] <= distance) low = middle;
      else high = middle;
    }
    const share = (distance - distances[low]) / (distances[high] - distances[low] || 1);
    const [a, b] = [slices[low], slices[high]];
    const mix = (key: "x" | "y" | "half" | "acrossX" | "acrossY") => a[key] + (b[key] - a[key]) * share;
    return { x: mix("x"), y: mix("y"), half: mix("half"), acrossX: mix("acrossX"), acrossY: mix("acrossY") };
  }
}
