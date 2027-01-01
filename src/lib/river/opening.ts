import { bed, water } from "./colors";
import {
  beadDrift,
  drawArm,
  drawBead,
  drawDroplet,
  drawSplash,
  drawSwell,
  sway,
  type Droplet,
  type DropletText,
} from "./droplets";
import { drawBanks, drawRibbon, drawRiver, waterline, type River, type RiverLook } from "./river";
import { brush, clamp01, easeOut, fill, fillEllipse, inside, type Canvas, type Point } from "./shapes";
import type { LinkState } from "./words";

/** How long the beds lie dry, and when everything has settled, in seconds. */
export const openingTimes = { dry: 0.5, end: 3.1 };

/** A stone in the dry bed, placed by its part of the river's length, 0 to 1. */
export type Stone = { part: number; across: number; size: number };

export type Course = {
  river: River;
  look: RiverLook;
  /** The bank whose side of the bed lies in shade: left (0) or right (1) */
  shadedBank: 0 | 1;
  stones: Stone[];
  /** Varies the shape of the water's front. */
  phase: number;
  start: number;
  seconds: number;
  /** A thin sheet of water without surges or drops, for ponds */
  calm?: boolean;
};

/** How far the deep current trails behind the first water */
const TRAIL = 2;

const reach = ({ river }: Course) => river.length + TRAIL + 0.4;

/** The water speeds up a little on its way. */
const progress = (t: number) => 0.68 * t + 0.32 * t * t;
const whenProgress = (part: number) => (Math.sqrt(0.68 ** 2 + 4 * 0.32 * part) - 0.68) / 0.64;

/** Where the front of the water is, in river widths from the spring. */
export const frontAt = (course: Course, seconds: number) =>
  reach(course) * progress(clamp01((seconds - course.start) / course.seconds));

/** When the water reaches a place along the river. */
export const arrivalAt = (course: Course, along: number) =>
  course.start + course.seconds * whenProgress(Math.min(1, along / reach(course)));

/** Everything the water covers up to its front, which has uneven lobes and climbs the banks. */
function covered({ river, phase }: Course, front: number, bulge: number, phaseShift = 0) {
  const seed = phase + phaseShift;
  const tip = (across: number) => {
    const fromMiddle = Math.abs(across * 2 - 1);
    const lobes =
      0.15 * Math.sin(across * 10 + seed + front * 2.4) + 0.08 * Math.sin(across * 21 - front * 3.6 + seed);
    return Math.max(0, Math.min(river.length, front - bulge * fromMiddle ** 2.2 + lobes));
  };
  const climb = (along: number) =>
    front < river.length + 0.3
      ? 0.075 *
        Math.exp(-(((front - along - 0.75) / 0.5) ** 2)) *
        (1 + 0.5 * Math.sin(along * 9 + front * 5))
      : 0;
  const side = (across: number) => {
    const end = tip(across);
    const direction = across < 0.5 ? -1 : 1;
    return Array.from({ length: 71 }, (_, i) => {
      const along = (end * i) / 70;
      return river.at(along, across + direction * climb(along));
    });
  };
  const edge = Array.from({ length: 35 }, (_, i) => {
    const across = -0.03 + (1.06 * (i + 1)) / 36;
    return river.at(tip(across), across);
  });
  return [...side(-0.03), ...edge, ...side(1.03).reverse()];
}

function drawStone(c: Canvas, [x, y]: Point, size: number) {
  const at = (px: number, py: number): Point => [x + px * size, y + py * size];
  fill(c, [at(-0.5, 0), at(0.4, -0.05), at(1, 0.22), at(0.5, 0.32), at(-0.35, 0.1)], bed.stoneShadow);
  const outline = [
    at(-0.5, 0),
    at(-0.45, -0.25),
    at(-0.22, -0.46),
    at(0.12, -0.5),
    at(0.36, -0.31),
    at(0.5, -0.02),
    at(0.3, 0.03),
    at(-0.2, 0.035),
  ];
  fill(c, outline, bed.stoneShade);
  fill(c, [...outline.slice(0, 4), at(0.12, -0.36), at(-0.14, -0.26), at(-0.2, 0.035)], bed.stoneLit);
}

/** Bare earth with an old channel where the current will run, and a few old waterlines. */
function drawDryBed(c: Canvas, { river, look, shadedBank, stones, calm }: Course) {
  drawBanks(c, river, look);
  const edge = waterline(river);
  const { length } = river;
  fill(c, edge, bed.floor);
  inside(c, edge, () => {
    for (const ribbon of look.ribbons) {
      if (ribbon.color === "deep") drawRibbon(c, river, ribbon, 0, bed.channel);
    }
    const shade: [number, number][] = [
      [0, 0.1],
      [length * 0.3, 0.13],
      [length * 0.6, 0.08],
      [length, 0.12],
    ];
    drawRibbon(c, river, { color: "deep", from: 0, to: length, across: shadedBank, half: shade, phase: 4 }, 0, bed.shade);
    if (calm) return;
    for (const [part, span, side] of [
      [0.24, 0.3, 0.8],
      [0.36, 0.2, 0.24],
      [0.52, 0.24, 0.8],
      [0.66, 0.18, 0.27],
      [0.8, 0.16, 0.74],
    ]) {
      const across = shadedBank ? 1 - side : side;
      const mark = [0, 1, 2, 3, 4].map((i) =>
        river.at(length * (part + 0.035 * span * i), across + 0.015 * Math.sin(i)),
      );
      brush(c, mark, 5, bed.mark, 0.5, 0.5);
    }
  });
  for (const { part, across, size } of stones) drawStone(c, river.at(length * part, across), size);
}

/** The dark face of the water leads. A pale crest, the river's blue and the deep current follow it. */
function drawFront(c: Canvas, course: Course, front: number, time: number, seconds: number) {
  const { river, look, calm } = course;
  const shallow = { ...look, ribbons: look.ribbons.filter((ribbon) => ribbon.color === "pale") };
  fill(c, covered(course, front + 0.16, 0.55), bed.wet);
  if (!calm) fill(c, covered(course, front + 0.03, 0.55), water.deep);
  fill(c, covered(course, front - (calm ? 0 : 0.13), 0.55), water.pale);
  inside(c, covered(course, front - 0.42, 0.8, 1), () => drawRiver(c, river, shallow, time));
  inside(c, covered(course, front - 1, 1.1, 2), () => drawRiver(c, river, look, time));
  if (calm) return;

  // Two pale surges chase the front.
  for (const surge of [0, 1]) {
    const crest = front - 1.15 - surge * 0.95;
    if (crest < 0.3 || crest > river.length) continue;
    const [from, to] = surge ? [0.34, 0.93] : [0.08, 0.7];
    const points = Array.from({ length: 15 }, (_, i) => {
      const across = from + ((to - from) * i) / 14;
      const along = crest - 0.5 * (i / 7 - 1) ** 2 + 0.05 * Math.sin(across * 13 + front * 2);
      return river.at(Math.max(0, along), across);
    });
    const [[ax, ay], [bx, by]] = [points[0], points[14]];
    brush(c, points, Math.hypot(ax - bx, ay - by) * (0.2 - 0.06 * surge), water.pale, 0.55, 0.45);
  }

  if (front > river.length + 0.3) return;
  const [[lx, ly], [rx, ry]] = [river.at(front, 0), river.at(front, 1)];
  const width = Math.hypot(lx - rx, ly - ry);
  for (let i = 0; i < 11; i++) {
    const t = (seconds * 3.4 + i * 0.191) % 1;
    const across = 0.07 + 0.086 * i;
    const [x, y] = river.at(front - 0.5 * Math.abs(across * 2 - 1) ** 2 - 0.08 + t * 0.75, across);
    drawBead(c, {
      x,
      y: y - width * (0.2 + 0.14 * ((i * 7) % 3)) * 4 * t * (1 - t),
      size: width * (0.02 + 0.012 * ((i * 5) % 3)) * (1 - t * 0.4),
      turn: 1.1 + t * 1.4,
    });
  }
}

/** Draws a river at a moment of the opening. */
export function drawCourse(c: Canvas, course: Course, time: number, seconds: number | null) {
  const front = seconds === null ? Infinity : frontAt(course, seconds);
  if (seconds === null || front >= course.river.length + TRAIL) {
    drawRiver(c, course.river, course.look, time);
    return;
  }
  drawDryBed(c, course);
  if (front > 0) drawFront(c, course, front, time, seconds);
}

/** How long the water swells before it bursts, in seconds. */
const SWELL = 0.13;

/** Shoots past 1, swings back, and settles there. */
const spring = (seconds: number, damping: number, speed: number) =>
  seconds <= 0 ? 0 : 1 - Math.exp(-damping * seconds) * Math.cos(speed * seconds);

/** The crown of water around a droplet. It jumps up and sinks back into the river. */
function drawCrown(c: Canvas, { splash: [x, y], crown, middle }: Droplet, seconds: number) {
  const up = easeOut(seconds / 0.13);
  const down = clamp01((seconds - 0.17) / 0.31);
  const length = crown * 2.7 * up * (1 - down * down);
  if (length < 6) return;
  const lean = Math.cos(Math.atan2(middle[1] - y, middle[0] - x)) * 0.18;
  const width = crown * 0.95 * (1 - down * 0.5);
  for (const [side, part, color] of [
    [-0.95, 0.62, water.spray],
    [0.95, 0.66, water.spray],
    [-0.62, 0.92, water.pale],
    [0.6, 0.8, water.pale],
    [-0.25, 0.78, water.spray],
    [0.22, 1, water.spray],
  ] as const) {
    const angle = -Math.PI / 2 + side * 0.85 - lean;
    drawArm(c, x + side * crown * 0.9, y + 8, angle, length * part, width, side * 0.35, color);
  }
  const spread = (0.4 + 0.6 * up) * (1 - down * 0.5);
  fillEllipse(c, x, y + 8, crown * 1.45 * spread, crown * 0.42 * (1 - down * 0.5), water.spray);
}

/** Rings that run out over the water from where a droplet left it. */
function drawRings(c: Canvas, { splash: [x, y], crown }: Droplet, seconds: number) {
  for (const delay of [0, 0.12]) {
    const t = (seconds - delay) / 0.58;
    if (t <= 0 || t >= 1) continue;
    const ring = Array.from({ length: 27 }, (_, i): Point => {
      const angle = (i / 26) * 5.4 + 0.4;
      return [
        x + Math.cos(angle) * crown * (0.8 + 3.4 * t),
        y + 8 + Math.sin(angle) * crown * (0.25 + 1.05 * t),
      ];
    });
    brush(c, ring, crown * 0.3 * (1 - t), water.pale, 0.4, 0.4);
  }
}

/** Drops that fly out of the splash and fall back. */
function drawSpray(c: Canvas, { splash: [x, y], crown }: Droplet, seconds: number) {
  if (seconds > 0.75) return;
  for (let i = 0; i < 13; i++) {
    const angle = -Math.PI * (0.06 + (0.88 * i) / 12);
    const speed = crown * (7.8 + ((i * 5) % 7) * 1.4);
    const [vx, vy] = [Math.cos(angle) * speed, Math.sin(angle) * speed * 1.5];
    const dropY = y + vy * seconds + 1775 * seconds ** 2;
    if (dropY > y + 26) continue;
    drawBead(c, {
      x: x + vx * seconds,
      y: dropY,
      size: crown * (0.12 + ((i * 3) % 5) * 0.034),
      turn: Math.atan2(vy + 3550 * seconds, vx) + Math.PI / 2,
    });
  }
}

/**
 * A droplet that bursts out of the river toward the viewer, `seconds` after it left the water. It
 * stretches, overshoots, and then stops in the air while the river flows on.
 */
export function drawThrown(c: Canvas, droplet: Droplet, text: DropletText, state: LinkState, time: number, seconds: number) {
  if (seconds <= -SWELL) return;
  const { splash, crown, middle, outline, beads } = droplet;
  if (seconds > 0) drawRings(c, droplet, seconds);
  if (seconds < 0.04) drawSwell(c, droplet, easeOut((seconds + SWELL) / SWELL));
  if (seconds <= 0) return;

  const length = spring(seconds, 9.75, 16.9);
  const width = spring(seconds - 0.042, 9.1, 18.8);
  const settled = clamp01((seconds - 0.42) / 0.27);
  if (seconds > 0.12) drawSplash(c, droplet, crown * easeOut((seconds - 0.12) / 0.23));

  const [x, y] = splash;
  const [tipX, tipY] = outline[0];
  const angle = Math.atan2(middle[1] - y, middle[0] - x);
  c.save();
  c.translate(x + (tipX - x) * Math.min(1, length), y + (tipY - y) * Math.min(1, length));
  c.rotate(angle);
  c.scale(Math.max(0.001, length), Math.max(0.001, width));
  c.rotate(-angle);
  c.translate(-tipX, -tipY);
  sway(c, droplet, time, settled);
  drawDroplet(c, droplet, text, state, clamp01(seconds / 0.23));
  c.restore();
  drawCrown(c, droplet, seconds);

  // These small drops slow down and stop with it. The rest fall back.
  beads.forEach((bead, i) => {
    const t = easeOut((seconds - 0.023 * i) / 0.38);
    if (t <= 0) return;
    drawBead(c, {
      x: x + (bead.x - x) * t,
      y: y + (bead.y - y) * t - 40 * Math.sin(Math.PI * t) * (1 - t) + beadDrift(droplet, i, time) * settled,
      size: bead.size * Math.min(1, t * 1.6),
      turn: bead.turn,
    });
  });
  drawSpray(c, droplet, seconds);
}
