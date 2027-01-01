import { between, cross, dot, plus, times, unit, type Seen, type Spot } from "@/lib/falcon/camera";
import { eased, mixed } from "@/lib/falcon/ink";
import { spline, type Point } from "@/lib/river/shapes";
import type { Frame } from "./frame";
import { plumage, tone } from "./plumage";

export type Beat = {
  /** Where the wings are in their beat: a quarter turn is all the way up, and three quarters all the way down. */
  phase: number;
  /** How far they swing in a beat, from a glide at 0 to full strokes at 1 */
  power: number;
  /** How far they have opened into the pose with the stats, 0 to 1 */
  open: number;
  /** How far they rise and fall while the hawk holds that pose */
  sway: number;
  time: number;
  wind: number;
};

/** One long feather on the bones: how far along them, its angle back from them, its length and half its width */
const quills = [
  { along: 700, angle: 0.06, length: 400, width: 36 },
  { along: 684, angle: 0.28, length: 440, width: 46 },
  { along: 654, angle: 0.52, length: 450, width: 56 },
  { along: 606, angle: 0.78, length: 430, width: 66 },
  { along: 530, angle: 1.04, length: 400, width: 76 },
  { along: 430, angle: 1.26, length: 380, width: 82 },
  { along: 310, angle: 1.42, length: 370, width: 86 },
  { along: 180, angle: 1.54, length: 360, width: 86 },
  { along: 50, angle: 1.66, length: 340, width: 80 },
];
const SPAN = 700;
const ARM = 290;

/** The pose with the stats: the front edge from the shoulder to the hand, then each feather's root and tip */
type Raised = { edge: [number, number][]; feathers: [number, number, number, number][]; width: number };
const raised: Record<"near" | "far", Raised> = {
  near: {
    edge: [[530, 512], [650, 398], [790, 312], [950, 262], [1120, 248], [1290, 268], [1440, 326]],
    feathers: [
      [1418, 338, 1690, 232], [1405, 346, 1810, 326], [1380, 350, 1850, 444], [1325, 346, 1770, 552], [1240, 326, 1640, 630],
      [1120, 290, 1480, 672], [960, 310, 1290, 690], [800, 370, 1090, 684], [620, 500, 870, 656],
    ],
    width: 1.12,
  },
  far: {
    edge: [[540, 470], [570, 390], [600, 330], [636, 280], [676, 240], [716, 212], [750, 196]],
    feathers: [
      [750, 198, 850, 84], [748, 204, 920, 124], [742, 214, 960, 186], [726, 232, 964, 254], [702, 258, 944, 316],
      [672, 294, 910, 366], [640, 334, 866, 406], [606, 384, 810, 440], [574, 430, 750, 470],
    ],
    width: 0.5,
  },
};

const { dark, navy, slate, blue, sky, orange, light, clay, rust } = plumage;
/** The feathers of the wing in two tones each, seen from above and from below: the long ones by turns, three rows of shorter ones, and the front edge */
type Tones = [base: string, shade: string];
const colors: Record<"above" | "below", { long: Tones[]; rows: Tones[]; edge: Tones }> = {
  above: { long: [[navy, dark], [slate, navy]], rows: [[blue, slate], [slate, navy], [sky, blue]], edge: [navy, slate] },
  below: { long: [[navy, dark], [slate, navy]], rows: [[clay, rust], [light, orange], [blue, slate]], edge: [navy, slate] },
};
/** The rows of shorter feathers: how far along the long ones they reach, and how many there are */
const covers = [{ reach: 0.62, count: 9 }, { reach: 0.4, count: 9 }, { reach: 0.2, count: 8 }];

type Laid = { root: Spot; tip: Spot; across: Spot; up: Spot; width: number; along: number };

/** A wing in one moment. `side` is 1 for the wing toward the viewer. */
export class Wing {
  private readonly feathers: Laid[];
  private readonly edge: Spot[];
  private readonly up: Spot;

  constructor(
    private readonly side: 1 | -1,
    private readonly beat: Beat,
  ) {
    const { open, sway, time, wind } = beat;
    const target = raised[side > 0 ? "near" : "far"];
    const at = this.bones();
    // The last lift swings around the shoulder, so the wing never shrinks on its way.
    const resting = (x: number, y: number): Spot => {
      const reach = Math.hypot(x - 560, y - 500);
      const angle = Math.atan2(y - 500, x - 560) - sway * (reach / 1000);
      return [560 + reach * Math.cos(angle), 500 + reach * Math.sin(angle), side * (70 + reach * 0.16)];
    };
    const swung = (from: Spot, to: Spot): Spot => {
      if (open <= 0) return from;
      const shoulder: Spot = [575, 490, side * 60];
      const [a, b] = [plus(from, shoulder, -1), plus(to, shoulder, -1)];
      const mid = between(a, b, open);
      return plus(shoulder, unit(mid), mixed(Math.hypot(...a), Math.hypot(...b), open));
    };
    this.feathers = quills.map(({ along, angle, length, width }, i) => {
      const { spot, along: outward, back, up } = at(along);
      const flutter = wind * 14 * Math.sin(time * 8 + i * 1.3 + side);
      const direction = plus(times(outward, Math.cos(angle)), back, Math.sin(angle));
      const [rx, ry, tx, ty] = target.feathers[i];
      const root = swung(plus(spot, back, 16), resting(rx, ry));
      const tip = plus(swung(plus(spot, direction, length), resting(tx, ty)), up, flutter);
      const surface = unit(between(up, [0, -0.3, -0.95 * side], open));
      return { root, tip, across: unit(cross(surface, plus(tip, root, -1))), up: surface, width: width * mixed(1, target.width, open), along: along / SPAN };
    });
    const corners = target.edge.map(([x, y], i) => {
      const { spot, back } = at((i / (target.edge.length - 1)) * SPAN);
      return swung(plus(spot, back, -12), resting(x, y));
    });
    this.edge = spline(corners, 4) as Spot[];
    this.up = unit(between(at(SPAN * 0.5).up, [0, -0.3, -0.95 * side], open));
  }

  /** The bones while it beats. The hand follows the arm a little late, so the stroke runs out along the wing. */
  private bones() {
    const { phase, power } = this.beat;
    const { side } = this;
    const swing = (late: number) => power * Math.sin(phase - late);
    const folded = power * (0.5 + 0.5 * Math.cos(phase));
    const arm = { lift: 0.2 + 0.6 * swing(0), sweep: mixed(-0.28, 0.1, folded) };
    // In a glide the tips curl up.
    const hand = { lift: 0.06 + 4 * Math.max(0, 0.42 - power) + 0.95 * swing(0.75), sweep: mixed(0.62, 1.05, folded) };
    const count = 24;
    let spot: Spot = [575, 490, side * 60];
    const joints = Array.from({ length: count + 2 }, (_, i) => {
      const wrist = eased(ARM - 230, ARM + 330, (i / count) * SPAN);
      const [sweep, lift] = [mixed(arm.sweep, hand.sweep, wrist), mixed(arm.lift, hand.lift, wrist)];
      const along: Spot = [Math.sin(sweep), -Math.cos(sweep) * Math.sin(lift), side * Math.cos(sweep) * Math.cos(lift)];
      const straight: Spot = [1, 0.12, 0];
      const back = unit(plus(straight, along, -dot(straight, along)));
      const joint = { spot, along, back, up: times(cross(back, along), side) };
      spot = plus(spot, along, SPAN / count);
      return joint;
    });
    return (length: number) => {
      const place = Math.max(0, Math.min(count + 0.99, (length / SPAN) * count));
      const i = Math.floor(place);
      const [a, b, t] = [joints[i], joints[i + 1], place - i];
      return {
        spot: between(a.spot, b.spot, t),
        along: unit(between(a.along, b.along, t)),
        back: unit(between(a.back, b.back, t)),
        up: unit(between(a.up, b.up, t)),
      };
    };
  }

  tips(frame: Frame) {
    return this.feathers.map(({ tip }): Point => {
      const [x, y] = frame.seeWing(tip);
      return [x, y];
    });
  }

  /** The long feathers, three rows of shorter ones over them, and the front edge */
  draw(frame: Frame) {
    const { feathers } = this;
    const lit = frame.lit(this.up);
    const at = ({ root, tip, across, width }: Laid, t: number, u: number) => frame.seeWing(plus(between(root, tip, t), across, u * width));
    const above = (feather: Laid) => frame.shows(between(feather.root, feather.tip, 0.35), feather.up);
    /** The front edge, where a feather begins */
    const front = (along: number) => {
      const place = along * (this.edge.length - 1);
      const i = Math.min(this.edge.length - 2, Math.floor(place));
      return frame.seeWing(between(this.edge[i], this.edge[i + 1], place - i));
    };
    const tint = (color: string, isAbove: boolean) => tone(color, isAbove ? lit : 0.25 - lit * 0.4);

    const side = (isAbove: boolean) => (isAbove ? colors.above : colors.below);
    const long = feathers.map((feather, i) => {
      const end = spline([[1, 0.25], [0.86, 0.62], [0.6, 0.95], [0.3, 0.95], [0, 0.7]], 5);
      const place = (points: number[][]) => points.map(([t, u]) => at(feather, t, u));
      const start = spline([[0, -0.25], [0.18, -0.7], [0.42, -0.95], [0.72, -0.8], [0.9, -0.4], [1, 0.25]], 5);
      const isAbove = above(feather);
      return { shape: place([...start.slice(0, -1), ...end]), lower: place([[0, 0.1], [0.6, 0.12], ...end]), isAbove, tones: side(isAbove).long[i % 2] };
    });
    if (long.filter(({ isAbove }) => isAbove).length * 2 < long.length) long.reverse();
    for (const { shape, lower, isAbove, tones } of long) {
      frame.fill([shape], tint(tones[0], isAbove));
      frame.fill([lower], tint(tones[1], isAbove), 0);
    }

    /** A spot on the wing between the long feathers: `across` counts them from the tip inward, and `along` runs down them. */
    const last = feathers.length - 1;
    const spread = (across: number, along: number) => {
      const place = Math.max(0, Math.min(last, across));
      const i = Math.min(last - 1, Math.floor(place));
      const [a, b] = [feathers[i], feathers[i + 1]];
      const root = front(mixed(a.along, b.along, place - i));
      const [p, q] = [at(a, along, 0), at(b, along, 0)];
      const spot = p.map((value, k) => mixed(value, q[k], place - i)) as Seen;
      // Close to the front edge, everything starts from the edge itself.
      const near = Math.max(0, 1 - along / 0.12);
      return spot.map((value, k) => mixed(value, root[k], near)) as Seen;
    };
    covers.forEach(({ reach, count }, r) => {
      const half = (last / count) * 0.62;
      for (let i = 0; i < count; i++) {
        const middle = ((i + 0.5) / count) * last;
        const isAbove = above(feathers[Math.round(middle)]);
        const [base, shade] = side(isAbove).rows[r];
        const place = (points: number[][]) => points.map(([t, u]) => spread(middle + u * half, t * reach));
        frame.fill([place(cover.whole)], tint(base, isAbove), 0.8);
        frame.fill([place(cover.lower)], tint(shade, isAbove), 0);
      }
    });

    const line = this.edge.map((spot) => frame.seeWing(spot));
    const band = (from: number, to: number) => {
      const beside = (k: number) =>
        line.map(([x, y, scale], i): Seen => {
          const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
          const length = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
          const half = mixed(34, 5, (i / (line.length - 1)) ** 1.4) * scale * k;
          return [x + ((q[1] - p[1]) / length) * half, y - ((q[0] - p[0]) / length) * half, scale];
        });
      return [...beside(from), ...beside(to).reverse()];
    };
    const arm = above(feathers[5]);
    const strips = (from: number, to: number) => {
      const whole = band(from, to);
      const n = line.length;
      return line.slice(1).map((_, i) => [whole[i], whole[i + 1], whole[2 * n - 2 - i], whole[2 * n - 1 - i]]);
    };
    const [base, shine] = side(arm).edge;
    frame.fill(strips(-1, 1), tint(base, arm));
    frame.fill(strips(-0.75, -0.1), tint(shine, arm));
  }
}

/** A short feather with a pointed end, and the part of it in the shade: along it, and across from -1 to 1 */
const cover = {
  whole: [...spline([[0, -1], [0.6, -1], [0.88, -0.6], [1, 0.1]], 3), ...spline([[1, 0.1], [0.88, 0.7], [0.6, 1], [0, 1]], 3).slice(1)],
  lower: [[0, 0.25], [0.6, 0.2], ...spline([[1, 0.1], [0.88, 0.7], [0.6, 1], [0, 1]], 3)],
};
