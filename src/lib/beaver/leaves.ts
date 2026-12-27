import { mixed } from "@/lib/falcon/ink";
import { water } from "@/lib/river/colors";
import { clamp01, smooth, type Canvas, type Point } from "@/lib/river/shapes";
import type { WideningRiver } from "@/lib/river/widening-river";
import type { Treat } from "./life";
import { brush, cut, fill, inside, leafy, rim } from "./pen";
import { SIN, type Vec } from "./space";

const shape = cut([
  [-74, 0, 1],
  [-40, -30],
  [10, -36],
  [52, -18],
  [78, 4, 1],
  [46, 26],
  [0, 34],
  [-44, 24],
]);
const shadeHalf: Point[] = [
  [-80, 4],
  [80, 4],
  [80, 50],
  [-80, 50],
];

/** Seconds from the bank down to the water */
const FALL = 0.7;
/** Units that it drifts in a second */
const PACE = 480;

/** Where the beaver's pond is, in units of the picture, and how big the beaver is */
export type Home = { x: number; y: number; size: number };

/** Places in front of the beaver where leaves wait, in the beaver's units */
export const spots: Vec[] = [
  [-300, 0, 236],
  [300, 0, 236],
  [-440, 0, 150],
  [440, 0, 150],
];

/** A leaf that falls into the river beside an opened question, and drifts down to the beaver */
export class Leaf implements Treat {
  taken = false;
  private age = 0;
  private river!: WideningRiver;
  private beaver!: Home;
  private from = 0;
  private to = 0;
  private drift = 1;

  /** `y` is how far down the picture it falls. `spot` is where it will wait. */
  constructor(
    river: WideningRiver,
    beaver: Home,
    private readonly y: number,
    readonly spot: number,
  ) {
    this.follow(river, beaver);
  }

  /** Opening a question can stretch the picture, and then the leaf goes on in the new river. */
  follow(river: WideningRiver, beaver: Home) {
    this.river = river;
    this.beaver = beaver;
    this.to = river.distanceTo(beaver.y + spots[this.spot][2] * SIN * beaver.size);
    this.from = Math.min(river.distanceTo(Math.max(30, this.y)), this.to - 700 * beaver.size);
    this.drift = Math.max(1.6, Math.min(4.2, (this.to - this.from) / PACE));
  }

  /** It lies in the water in front of the beaver. */
  get ready() {
    return this.age > FALL + this.drift;
  }

  /** It has come so far that it's in front of the beaver. */
  get close() {
    return this.age > FALL + this.drift * 0.72;
  }

  move(seconds: number) {
    this.age += seconds;
  }

  get place(): Point {
    const { beaver } = this;
    const [spotX] = spots[this.spot];
    const t = clamp01((this.age - FALL) / this.drift);
    // It starts gently, and slows down beside the beaver.
    const [x, y] = this.river.at(mixed(this.from, this.to, 0.35 * t + 0.65 * smooth(t)), 0.5 - Math.sign(spotX) * 0.12);
    // It makes a bow around the beaver.
    const near = clamp01((y - beaver.y) / (460 * beaver.size) + 1);
    const wide = spotX * beaver.size + Math.sign(spotX) * 190 * Math.sin(Math.PI * clamp01(near * 1.05)) * beaver.size;
    const sway = Math.sin(this.age * 2.1) * 7;
    return [mixed(x, beaver.x + wide, smooth(near * 1.6)) + sway, y + Math.sin(this.age * 1.7) * 3];
  }

  /** Where that is for the beaver */
  get at(): Vec {
    const [x, y] = this.place;
    const { beaver } = this;
    return [(x - beaver.x) / beaver.size, 0, (y - beaver.y) / beaver.size / SIN];
  }

  draw(c: Canvas) {
    const [x, y] = this.place;
    const height = 320 * (1 - clamp01(this.age / FALL) ** 2);
    const onWater = this.age - FALL;
    const size = mixed(0.62, 0.95 * this.beaver.size, clamp01(onWater / this.drift));
    c.save();
    c.translate(x, y);
    if (onWater > 0) {
      // Rings where it lands, and then around it
      for (const start of [0, 0.35, 1.9, 3.3]) {
        const t = (onWater - start) / 1.3;
        if (t <= 0 || t >= 1) continue;
        c.beginPath();
        c.ellipse(0, 8, 60 + 90 * t, 20 + 32 * t, 0, 0, Math.PI * 2);
        c.lineWidth = 8 * (1 - t);
        c.strokeStyle = water.pale;
        c.stroke();
      }
    }
    c.scale(size, size);
    const near = 1 - height / 420;
    c.beginPath();
    c.ellipse(0, 16, 70 * near, 20 * near, 0, 0, Math.PI * 2);
    c.fillStyle = "rgba(38, 44, 102, 0.25)";
    c.fill();
    c.translate(Math.sin(this.age * 6) * height * 0.12, -height);
    c.rotate(-0.3 + 0.35 * Math.sin(this.age * 1.3) + (height / 320) * 1.6);
    rim(c, shape, 5, leafy.vein);
    fill(c, shape, leafy.light);
    inside(c, shape, () => fill(c, shadeHalf, leafy.shade));
    brush(
      c,
      [
        [-92, -2],
        [0, 4],
        [74, 4],
      ],
      6,
      leafy.vein,
      0,
      0.4,
    );
    c.restore();
  }
}
