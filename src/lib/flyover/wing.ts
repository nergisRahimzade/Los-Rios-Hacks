import { clamp01, fill, inside, smooth, spline, type Canvas, type Point } from "@/lib/river/shapes";
import { mixed, SHOULDER, View } from "./view";

/** Everything here is in the pixels of the sketch. The wing's joint runs along this line. */
const JOINT: Point = SHOULDER;
const SLOPE = 0.109;
const REACH = 660;

/** How far each end of the wing is raised: 1 is the sketch, 0 points at the viewer, -1 is all the way down. */
export type WingPose = { root: number; tip: number };

type Tones = { lit: string; dim: string };
type WingColors = Record<"flight" | "rim" | "middle" | "coverts" | "trim" | "band", Tones>;

/** Seen from below in the shade, and from above in the sun. */
const below: WingColors = {
  flight: { lit: "#3d4e94", dim: "#2a3370" },
  rim: { lit: "#d5805a", dim: "#b56853" },
  middle: { lit: "#4a5fa8", dim: "#364487" },
  coverts: { lit: "#dc8f64", dim: "#b96a50" },
  trim: { lit: "#fbe6d2", dim: "#d9c6d4" },
  band: { lit: "#5b73ba", dim: "#2a3370" },
};
const above: WingColors = {
  flight: { lit: "#4d62aa", dim: "#2f3a78" },
  rim: { lit: "#e39a6c", dim: "#c27354" },
  middle: { lit: "#5b73ba", dim: "#3f5099" },
  coverts: { lit: "#4d62aa", dim: "#3a4a90" },
  trim: { lit: "#fff1dd", dim: "#e0d0dc" },
  band: { lit: "#6f88c8", dim: "#2f3a78" },
};

const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export function mix(a: string, b: string, part: number) {
  const [from, to] = [parse(a), parse(b)];
  return `#${from.map((n, i) => Math.round(n + (to[i] - n) * part).toString(16).padStart(2, "0")).join("")}`;
}

/** An outline made of smooth stretches that meet in corners. */
export const shape = (...stretches: Point[][]) =>
  stretches.flatMap((points) => (points.length > 2 ? (spline(points, 10) as Point[]) : points));

const lead: Point[] = [[365, 236], [430, 197], [505, 160], [590, 131], [680, 122], [752, 136], [812, 163], [868, 177]];
const root: Point[] = [[900, 303], [850, 304], [790, 312], [718, 309], [640, 328], [570, 321], [480, 296], [430, 290], [385, 301]];

// The two long crescents at the end of the wing
const crescents = shape(
  lead,
  [[868, 177], [912, 172], [938, 142]],
  [[938, 142], [934, 180], [894, 207]],
  [[894, 207], [945, 241], [1028, 240]],
  [[1028, 240], [986, 282], [900, 303]],
  root,
);
const crescentShade = [
  shape([[870, 186], [914, 184], [938, 142]], [[938, 142], [940, 184], [894, 209]], [[894, 209], [850, 220]]),
  shape([[900, 262], [960, 262], [1028, 240]], [[1028, 240], [986, 290], [900, 310]], [[900, 310], [820, 310]]),
];
// The three points inside them
const middle = shape(
  lead,
  [[868, 177], [850, 200], [858, 216]],
  [[858, 216], [890, 241], [948, 240]],
  [[948, 240], [928, 274], [872, 270]],
  [[872, 270], [872, 306], [890, 338]],
  [[890, 338], [840, 324], [800, 312]],
  root.slice(3),
);
const middleShade = [
  shape([[800, 226], [870, 256], [948, 240]], [[948, 240], [928, 284], [862, 278]], [[862, 278], [780, 262]]),
  shape([[790, 286], [840, 310], [890, 338]], [[890, 338], [830, 336], [740, 320]]),
];
// The same rhythm once more, for the short feathers near the body
const scallop = (dx: number, dy: number) =>
  shape(
    [[395, 236], [450, 207], [520, 176], [600, 156], [680 + dx, 150 + dy], [738 + dx, 166 + dy]],
    [[738 + dx, 166 + dy], [728 + dx, 188 + dy], [736 + dx, 200 + dy]],
    [[736 + dx, 200 + dy], [766 + dx, 214 + dy], [806 + dx, 210 + dy]],
    [[806 + dx, 210 + dy], [788 + dx, 238 + dy], [752 + dx, 238 + dy]],
    [[752 + dx, 238 + dy], [752 + dx, 262 + dy], [772 + dx, 286 + dy]],
    [[772 + dx, 286 + dy], [728 + dx, 286 + dy], [690 + dx, 270 + dy]],
    [[690 + dx, 270 + dy], [688 + dx, 292 + dy], [698 + dx, 312 + dy]],
    [[698 + dx, 312 + dy], [640, 322], [570, 318], [480, 296], [430, 290], [385, 301]],
  );
const coverts = scallop(0, 0);
const covertsTrim = scallop(15, 2);
const covertsShade = shape(
  [[380, 262], [450, 246], [540, 248], [600, 270]],
  [[600, 270], [586, 282], [592, 304]],
  [[592, 304], [640, 306], [672, 330]],
  [[672, 330], [570, 330], [480, 304], [430, 298], [380, 306]],
);
// The double line along the front of the wing
const bandUnder: Point[] = [[868, 177], [806, 178], [750, 162], [680, 149], [596, 155], [516, 177], [460, 203], [404, 238]];
const band = shape(lead, bandUnder, [[404, 238], [384, 250], [365, 236]]);
const bandLit = shape(lead, [[868, 177], [806, 170], [750, 150], [680, 136], [592, 144], [508, 170], [440, 204], [365, 240]]);

/** Points between the corners too, so long straight edges bend with the wing. */
const fine = (points: Point[]) =>
  points.flatMap((from, i): Point[] => {
    const to = points[(i + 1) % points.length];
    const count = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 14));
    return Array.from({ length: count }, (_, k) => [from[0] + ((to[0] - from[0]) * k) / count, from[1] + ((to[1] - from[1]) * k) / count]);
  });
const parts = {
  crescents: fine(crescents),
  crescentShade: crescentShade.map(fine),
  middle: fine(middle),
  middleShade: middleShade.map(fine),
  covertsTrim: fine(covertsTrim),
  coverts: fine(coverts),
  covertsShade: fine(covertsShade),
  band: fine(band),
  bandLit: fine(bandLit),
};

/** Where each spot of the raised wing in the sketch goes as the wing beats. */
function turned(pose: WingPose) {
  const turn = (x: number) => {
    const along = Math.max(0, Math.min(1, (x - JOINT[0]) / REACH));
    const k = Math.max(-1, Math.min(1, pose.root + (pose.tip - pose.root) * along ** 1.4));
    // The viewer is a little above the hawk, so a wing that points at them hangs below its joint.
    const near = Math.sqrt(1 - k * k);
    return { up: k - 0.32 * near, near };
  };
  const place = ([x, y]: Point): Point => {
    const joint = JOINT[1] + (x - JOINT[0]) * SLOPE;
    const { up, near } = turn(x);
    const out = joint - y;
    // What comes toward the viewer grows, and what goes down sweeps back a little less.
    const grow = 1 + near * 0.12 + (up < 0 ? 0.14 : 0);
    // Behind the joint, the wing's back edge lies on the body, and stays there however the rest moves.
    const held = out < 0 ? 1 - smooth(clamp01((x - 850) / 120)) : 0;
    return [x + near * out * 0.22 - (up < 0 ? up * out * -0.12 : 0), mixed(joint - out * up * grow, y, held)];
  };
  return { turn, place };
}

/** Where a spot under the wing is now, and how far it faces the viewer: 1 in the sketch, below 0 when hidden. */
export function underWing(pose: WingPose, point: Point) {
  const { turn, place } = turned(pose);
  return { point: place(point), open: turn(point[0]).up };
}

type Place = (point: Point) => Point;

/** Spread out to the side for the front view, and swept back along the body by the time it is seen from the side. */
function spread(view: View, pose: WingPose, side: 1 | -1): Place {
  const { turn } = view;
  const degrees = Math.PI / 180;
  const sweep = mixed(12, side > 0 ? 88 : 52, turn ** 1.25) * degrees;
  const tilt = (mixed(26, 0, turn) + 16 * Math.sin(turn * Math.PI)) * degrees;
  const [length, breadth, back] = [mixed(0.8, 1, turn), mixed(1.3, 1, turn), mixed(70, 0, turn)];
  // Halfway round, a wing all the way down would be edge on: the near one a whip, and the far one a stray limb.
  // So the downstroke is shallower there, and the far wing goes on staying behind the body.
  const halfway = Math.exp(-(((turn - 0.46) / 0.15) ** 2));
  const depth = side > 0 ? 1 - 0.65 * halfway : 1 - Math.max(0.5 * halfway, smooth(clamp01((turn - 0.4) / 0.25)));
  const raise = side > 0 ? 0 : 0.6 * smooth(clamp01((turn - 0.45) / 0.18));
  return ([x, y]) => {
    const s = (x - JOINT[0]) * length;
    const q = (JOINT[1] + (x - JOINT[0]) * SLOPE - y - back) * breadth;
    const along = Math.max(0, Math.min(1, (x - JOINT[0]) / REACH));
    const beat = pose.root + (pose.tip - pose.root) * along ** 1.4;
    const k = Math.max(raise, beat < 0 ? beat * depth : beat);
    const angle = (6 + k * mixed(50, 84, turn)) * degrees;
    const out = s * Math.cos(sweep) + q * Math.sin(sweep);
    const forward = q * Math.cos(sweep) - s * Math.sin(sweep);
    // The inner back corner of the wing stays on the body, where it lies in the sketch, so no gap opens behind it.
    const above = JOINT[1] + (x - JOINT[0]) * SLOPE - y;
    const held = (1 - smooth(clamp01((above + 10) / 95))) * (1 - smooth(clamp01((x - JOINT[0] - 90 - 130 * turn) / 300)));
    return view.project(
      mixed(forward * Math.cos(tilt), JOINT[0] - x, held),
      mixed(out * Math.sin(angle) + forward * Math.sin(tilt) - s * SLOPE * turn, JOINT[1] - y, held),
      side * mixed(mixed(34, 20, turn) + out * Math.cos(angle), 44, held),
    );
  };
}

const between = (a: Point, b: Point, t: number): Point => [mixed(a[0], b[0], t), mixed(a[1], b[1], t)];

/** Where each spot of the near wing goes. From the side, it follows the sketch exactly. */
export function nearPlace(view: View, pose: WingPose): Place {
  const traced = turned(pose).place;
  const settled = smooth(clamp01((view.turn - 0.5) / 0.5));
  if (settled >= 1) return traced;
  const open = spread(view, pose, 1);
  return (point) => between(open(point), traced(point), settled);
}

type Shapes = { crescents: Point[]; crescentShade: Point[][]; middle: Point[]; middleShade: Point[][]; covertsTrim: Point[]; coverts: Point[]; covertsShade: Point[]; band: Point[]; bandLit: Point[] };

function paintWing(c: Canvas, w: Shapes, outer: WingColors, mid: WingColors, inner: WingColors) {
  // A rust rim runs around the long feathers.
  c.lineJoin = "round";
  c.strokeStyle = outer.rim.lit;
  c.lineWidth = 9;
  c.beginPath();
  w.crescents.forEach(([x, y]) => c.lineTo(x, y));
  c.closePath();
  c.stroke();
  fill(c, w.crescents, outer.flight.lit);
  inside(c, w.crescents, () => w.crescentShade.forEach((points) => fill(c, points, outer.flight.dim)));
  fill(c, w.middle, mid.middle.lit);
  inside(c, w.middle, () => w.middleShade.forEach((points) => fill(c, points, mid.middle.dim)));
  fill(c, w.covertsTrim, inner.trim.lit);
  fill(c, w.coverts, inner.coverts.lit);
  inside(c, w.coverts, () => fill(c, w.covertsShade, inner.coverts.dim));
  fill(c, w.band, inner.band.dim);
  fill(c, w.bandLit, inner.band.lit);
}

/** Whether the top of the wing shows at a point along it. */
function topShows(place: Place, x: number, side: 1 | -1) {
  const y = JOINT[1] + (x - JOINT[0]) * SLOPE - 60;
  const [o, a, b] = [place([x, y]), place([x + 6, y]), place([x, y - 6])];
  return ((a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])) * side > 0;
}

/** The near wing. From the side and raised all the way, it is the wing in the sketch. */
export function drawWing(c: Canvas, view: View, pose: WingPose) {
  const place = nearPlace(view, pose);
  const colors = (x: number) => (topShows(place, x, 1) ? above : below);
  const all = (points: Point[]) => points.map(place);
  const shapes: Shapes = {
    ...parts,
    crescents: all(parts.crescents),
    crescentShade: parts.crescentShade.map(all),
    middle: all(parts.middle),
    middleShade: parts.middleShade.map(all),
    covertsTrim: all(parts.covertsTrim),
    coverts: all(parts.coverts),
    covertsShade: all(parts.covertsShade),
    band: all(parts.band),
    bandLit: all(parts.bandLit),
  };
  paintWing(c, shapes, colors(920), colors(780), colors(560));
}

const farOutline = shape(
  [[236, 214], [272, 196], [296, 168], [300, 142], [288, 112]],
  [[288, 112], [303, 126], [312, 142]],
  [[312, 142], [320, 128], [322, 108]],
  [[322, 108], [330, 132], [326, 162]],
  [[326, 162], [342, 160], [362, 148]],
  [[362, 148], [354, 168], [342, 180]],
  [[342, 180], [346, 194], [342, 216]],
);
const farInside = shape(
  [[262, 214], [298, 190], [311, 166], [311, 150]],
  [[311, 150], [316, 168], [314, 186]],
  [[314, 186], [326, 178], [338, 172]],
  [[338, 172], [330, 188], [328, 216]],
);

/** The same outline in `count` evenly spaced points. */
function spaced(points: Point[], count: number): Point[] {
  const lengths = points.map(([x, y], i) => Math.hypot(points[(i + 1) % points.length][0] - x, points[(i + 1) % points.length][1] - y));
  const total = lengths.reduce((a, b) => a + b, 0);
  let [i, passed] = [0, 0];
  return Array.from({ length: count }, (_, n) => {
    const at = (n / count) * total;
    while (i < points.length - 1 && passed + lengths[i] < at) passed += lengths[i++];
    return between(points[i], points[(i + 1) % points.length], lengths[i] ? (at - passed) / lengths[i] : 0);
  });
}
const handEdge = spaced(farOutline, parts.crescents.length);
/** The band runs along the front edge, so each spot on it goes wherever the nearest spot of that edge goes. */
const alongEdge = (points: Point[]) =>
  points.map(([x, y]) => {
    const distance = ([a, b]: Point) => Math.hypot(a - x, b - y);
    return handEdge[parts.crescents.reduce((best, point, i) => (distance(point) < distance(parts.crescents[best]) ? i : best), 0)];
  });
const hand = {
  crescents: handEdge,
  middle: spaced(farInside, parts.middle.length),
  covertsTrim: spaced(farInside, parts.covertsTrim.length),
  coverts: spaced(farInside, parts.coverts.length),
  band: alongEdge(parts.band),
  bandLit: alongEdge(parts.bandLit),
};

/** The far wing: spread like the near one from the front, and the small spiky hand behind the neck from the side. */
export function drawFarWing(c: Canvas, view: View, pose: WingPose) {
  const open = spread(view, pose, -1);
  const settled = smooth(clamp01((view.turn - 0.3) / 0.34));
  const lift = Math.max(-0.7, (pose.root + pose.tip) / 2);
  // It grows out of the back, and slants with it.
  const root = view.project(JOINT[0] - 290, JOINT[1] - 216, 0);
  const { slant } = view;
  const held = ([x, y]: Point): Point => {
    const out = 216 - y;
    const [dx, dy] = [x - 290 + (1 - lift) * out * 0.34, (1 - lift) * 26 - out * (0.22 + 0.78 * lift)];
    return [root[0] + dx * Math.cos(slant) - dy * Math.sin(slant), root[1] + dx * Math.sin(slant) + dy * Math.cos(slant)];
  };
  const all = (points: Point[], ends?: Point[]) => points.map((point, i) => (ends ? between(open(point), held(ends[i]), settled) : open(point)));
  // The shading folds away with the wing.
  const shades = settled < 0.5;
  const shapes: Shapes = {
    crescents: all(parts.crescents, hand.crescents),
    crescentShade: shades ? parts.crescentShade.map((s) => all(s)) : [],
    middle: all(parts.middle, hand.middle),
    middleShade: shades ? parts.middleShade.map((s) => all(s)) : [],
    covertsTrim: all(parts.covertsTrim, hand.covertsTrim),
    coverts: all(parts.coverts, hand.coverts),
    covertsShade: shades ? all(parts.covertsShade) : [],
    band: all(parts.band, hand.band),
    bandLit: all(parts.bandLit, hand.bandLit),
  };
  const colors = (x: number) => {
    if (settled < 0.5 && topShows(open, x, -1)) return above;
    const toward = (tones: Tones, color: string): Tones => ({ lit: mix(tones.lit, color, settled), dim: mix(tones.dim, color, settled) });
    return {
      ...below,
      flight: toward(below.flight, "#454f93"),
      rim: toward(below.rim, "#c07a68"),
      coverts: toward(below.coverts, "#c98a76"),
    };
  };
  paintWing(c, shapes, colors(920), colors(780), colors(560));
}

/** The wing's own beat. `strength` 0 holds the wing at `rest`. It lingers where the sketch has it. */
export function flap(phase: number, strength: number, rest: WingPose): WingPose {
  const beat = (at: number) => Math.max(-1, Math.min(1, 0.08 + 1.12 * Math.sin(at)));
  // The tip trails the shoulder, so the wing bends as it moves.
  return {
    root: rest.root + (beat(phase) - rest.root) * strength,
    tip: rest.tip + (beat(phase - 0.6) - rest.tip) * strength,
  };
}
