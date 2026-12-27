import { cross, plus, unit, type Seen, type Spot } from "@/lib/falcon/camera";
import { hull } from "@/lib/falcon/head";
import { eased, mixed, TURN } from "@/lib/falcon/ink";
import { spline, type Canvas, type Point } from "@/lib/river/shapes";
import { area, Frame, type Attitude } from "./frame";
import { drawHead } from "./head";
import { plumage } from "./plumage";
import { Wing, type Beat } from "./wing";

/*
 * The hawk of Cosumnes River College as a solid bird in flat shapes, without outlines: a round body with rows of
 * feathers, two wings on bones, and the logo's head. Two flat tones tell each feather from the next. It faces left, in the pixels of the sketch.
 */
export type HawkPose = Beat &
  Attitude & {
    /** How far the tail fans out, around 1 */
    fan: number;
    /** How far the feet trail, 0 to 1 */
    legs: number;
  };

/** The body from the neck to the tail: along, top, bottom, and how round it is */
const rings = spline([
  [400, 378, 566, 0.92], [470, 396, 636, 0.92], [540, 414, 684, 0.92], [640, 434, 712, 0.92], [760, 450, 716, 0.9], [900, 464, 700, 0.88],
  [1040, 474, 668, 0.86], [1180, 474, 622, 0.88], [1310, 474, 566, 0.95], [1420, 496, 524, 1],
], 6);

function ringAt(x: number) {
  const along = Math.max(400, Math.min(1420, x));
  const i = Math.max(1, rings.findIndex(([start]) => start >= along));
  const [a, b] = [rings[i - 1], rings[i]];
  const t = (along - a[0]) / (b[0] - a[0]);
  const [top, bottom] = [mixed(a[1], b[1], t), mixed(a[2], b[2], t)];
  const half = (bottom - top) / 2;
  return { middle: top + half, half, width: half * mixed(a[3], b[3], t) };
}

/** A spot on the body. `angle` 0 is the back, and a quarter turn is the near side. */
function onBody(x: number, angle: number): Spot {
  const { middle, half, width } = ringAt(x);
  return [x, middle - half * Math.cos(angle), width * Math.sin(angle)];
}

const { dark, navy, slate, blue, orange, light, clay, rust, cream, lavender, lilac, gold, goldShade } = plumage;

/** Which way the body faces at a spot */
function outOfBody(x: number, angle: number) {
  const { half, width } = ringAt(x);
  return unit([0, -Math.cos(angle) * width, Math.sin(angle) * half]);
}

/** Where the navy of the back ends */
const backEnds = (x: number) => (x < 640 ? mixed(1.34, 1.42, (x - 545) / 95) : mixed(1.42, 1.1, eased(640, 1400, x)));

/** Feathers over the body, in rows from the tail forward: along, length, half as wide as they are, and where around the body they lie */
type Row = { x: number; length: number; width: number; angles: number[]; colors: [base: string, shade: string][] };
const breast: [string, string] = [cream, lavender];
const belly: [string, string] = [lavender, lilac];
const back: [string, string] = [slate, navy];
const collar: [string, string] = [orange, clay];
const rows: Row[] = [
  { x: 1180, length: 220, width: 0.36, angles: [1.35, 1.95, 2.55], colors: [breast, breast, belly] },
  { x: 1190, length: 230, width: 0.32, angles: [0.28, 0.86], colors: [breast, breast] },
  { x: 1020, length: 230, width: 0.34, angles: [1.7, 2.25, 2.8], colors: [breast, belly, belly] },
  { x: 1010, length: 250, width: 0.34, angles: [0, 0.6, 1.16], colors: [back, back, back] },
  { x: 870, length: 220, width: 0.33, angles: [1.5, 2.02, 2.54, 3.06], colors: [breast, breast, belly, belly] },
  { x: 830, length: 250, width: 0.34, angles: [0.3, 0.9], colors: [[blue, slate], back] },
  { x: 730, length: 210, width: 0.32, angles: [1.72, 2.24, 2.76], colors: [breast, belly, belly] },
  { x: 660, length: 240, width: 0.34, angles: [0, 0.6, 1.16], colors: [back, [blue, slate], back] },
  { x: 610, length: 190, width: 0.31, angles: [1.5, 2, 2.5, 3], colors: [breast, breast, belly, belly] },
  { x: 500, length: 200, width: 0.3, angles: [1.62, 2.12, 2.62, 3.12], colors: [collar, collar, [clay, rust], [clay, rust]] },
];

/** The forked tail: each feather's tip and half its width, from the middle outward */
const tail: { tip: Point; out: number; width: number }[] = [
  { tip: [1800, 512], out: 0, width: 58 },
  { tip: [1930, 440], out: -44, width: 60 },
  { tip: [1920, 596], out: 44, width: 60 },
  { tip: [2010, 356], out: -96, width: 54 },
  { tip: [1980, 684], out: 96, width: 54 },
];

/** The legs, as round pieces: along, down, sideways, and half as thick as they are */
const thigh = [[770, 676, 0, 58], [850, 734, 0, 44], [920, 776, 0, 26]];
const toes = [
  [[915, 772, 0, 20], [962, 796, 0, 17], [1006, 790, 20, 14]],
  [[962, 796, 0, 17], [1016, 818, 0, 14]],
  [[950, 794, 0, 17], [996, 846, -18, 14]],
];
const claws = [[[1002, 790, 20, 13], [1050, 800, 24, 2]], [[1012, 817, 0, 13], [1058, 838, 0, 2]], [[993, 842, -18, 13], [1030, 880, -20, 2]]];

function drawBody(frame: Frame) {
  const steps = Array.from({ length: 35 }, (_, i) => 400 + (i / 34) * 1019.9);
  const around = steps.map((x) => Array.from({ length: 28 }, (_, i) => frame.see(onBody(x, (i / 28) * TURN))));
  frame.fill(around.slice(1).map((ring, i) => hull([...around[i], ...ring])), lavender);
  /** Lies on the body between two angles. The parts on the other side of it don't show. */
  const zone = (until: number, from: (x: number) => number, to: (x: number) => number, color: string) => {
    const pieces: Seen[][] = [];
    const along = steps.filter((x) => x <= until);
    for (const side of [-1, 1]) {
      for (let i = 1; i < along.length; i++) {
        const [a, b] = [along[i - 1], along[i]];
        for (let k = 0; k < 6; k++) {
          const at = (x: number, part: number) => frame.see(onBody(x, side * mixed(from(x), to(x), part)));
          const piece = [at(a, k / 6), at(b, k / 6), at(b, (k + 1) / 6), at(a, (k + 1) / 6)];
          if (area(piece) * side > 0) pieces.push(piece);
        }
      }
    }
    frame.fill(pieces, color);
  };
  zone(1420, () => 0, backEnds, navy);
  for (const { x, length, width, angles, colors } of rows) {
    for (const side of [-1, 1]) {
      angles.forEach((angle, i) => {
        if (side < 0 && (angle === 0 || angle > 3)) return;
        const middle = x + length * 0.4;
        if (!frame.shows(onBody(middle, side * angle), outOfBody(middle, side * angle))) return;
        const at = ([t, u]: number[]) => frame.see(onBody(x + length * t, side * (angle + u * width)));
        const [base, shade] = colors[i];
        frame.fill([feather.whole.map(at)], base, 0);
        frame.fill([feather.lower.map(at)], shade, 0);
      });
    }
  }
  zone(560, () => 1.3, () => Math.PI, orange);
  frame.fill([hull(around[0])], orange);
}

/** A short feather with a pointed end, and its lower part in the shade: along it, and across from -1 to 1 */
const feather = {
  whole: [...spline([[0, -1], [0.45, -1], [0.8, -0.62], [1, 0.05]], 4), ...spline([[1, 0.05], [0.8, 0.66], [0.45, 1], [0, 1]], 4).slice(1)],
  lower: [...spline([[0, 0.3], [0.5, 0.22], [1, 0.05]], 4), ...spline([[1, 0.05], [0.8, 0.66], [0.45, 1], [0, 1]], 4).slice(1)],
};

function drawTail(frame: Frame, { fan, time, wind }: HawkPose) {
  const order = tail.map((feather, i) => ({ ...feather, i })).reverse();
  for (const { tip, out, width, i } of order) {
    const root: Spot = [1330, 512 + (tip[1] - 512) * 0.12, out * 0.2];
    const end: Spot = [tip[0], 512 + (tip[1] - 512) * fan + wind * 9 * Math.sin(time * 6 + i), out * 1.7 * fan];
    const outward = plus(end, root, -1);
    const across = unit(cross([0, -0.25, 1], outward));
    const at = (t: number, u: number) => frame.see(plus(plus(root, outward, t), across, u * width * (0.55 + 0.6 * t)));
    const part = (from: number) => [
      ...spline([[from, -0.9], [mixed(from, 1, 0.55), -0.82], [1, 0]], 4).slice(0, -1),
      ...spline([[1, 0], [mixed(from, 1, 0.55), 0.82], [from, 0.9]], 4),
    ].map(([t, u]) => at(t, u));
    const lower = (from: number) => [
      [from, 0.12], [1, 0], ...spline([[1, 0], [mixed(from, 1, 0.55), 0.82], [from, 0.9]], 4).slice(1),
    ].map(([t, u]) => at(t, u));
    const outer = i % 2 === 1;
    for (const [from, base, shade] of [
      [0, outer ? orange : light, outer ? clay : orange],
      [0.6, cream, lavender],
      [0.68, outer ? navy : slate, outer ? dark : navy],
    ] as const) {
      frame.fill([part(from)], base);
      frame.fill([lower(from)], shade, 0);
    }
  }
}

function drawLeg(frame: Frame, side: 1 | -1, legs: number) {
  const near = side > 0;
  /** With `size` under 1, only the part that catches the light: thinner, and closer to the top */
  const pieces = (chain: number[][], size = 1) => {
    const rounds = chain.map(([x, y, z, half]) => {
      const drop = (x - 770) / 290;
      const [px, py, scale] = frame.see([x + (near ? 0 : 50) + drop * 60 * legs, y - drop * (30 + 50 * legs), side * 62 + z]);
      const [round, up] = [half * scale * size, half * scale * (1 - size)];
      return Array.from({ length: 24 }, (_, i): Seen => [px + up * 0.4 + round * Math.cos((i / 24) * TURN), py - up * 0.9 + round * Math.sin((i / 24) * TURN), scale]);
    });
    return rounds.slice(1).map((round, i) => hull([...rounds[i], ...round]) as Seen[]);
  };
  frame.fill(claws.flatMap((claw) => pieces(claw)), dark);
  frame.fill(toes.flatMap((toe) => pieces(toe)), goldShade);
  if (near) frame.fill(toes.flatMap((toe) => pieces(toe, 0.66)), gold);
  frame.fill(pieces(thigh), near ? lavender : lilac);
  if (near) frame.fill(pieces(thigh, 0.7), cream);
}

/** Draws the hawk with its breast on the canvas's origin. */
export function drawHawk(c: Canvas, pose: HawkPose) {
  const frame = new Frame(c, pose);
  c.lineJoin = "round";
  new Wing(-1, pose).draw(frame);
  drawTail(frame, pose);
  drawLeg(frame, -1, pose.legs);
  drawBody(frame);
  drawLeg(frame, 1, pose.legs);
  new Wing(1, pose).draw(frame);
  drawHead(frame, pose.time, pose.wind);
}

/** Where a spot on the raised near wing shows up, measured from the breast */
export function onWing(c: Canvas, [x, y]: Point, pose: HawkPose): Point {
  const [sx, sy] = new Frame(c, pose).seeWing([x, y, 150]);
  return [sx, sy];
}

/** The tips of the long feathers on both wings, measured from the breast */
export function featherTips(c: Canvas, pose: HawkPose): Point[] {
  const frame = new Frame(c, pose);
  return ([-1, 1] as const).flatMap((side) => new Wing(side, pose).tips(frame));
}
