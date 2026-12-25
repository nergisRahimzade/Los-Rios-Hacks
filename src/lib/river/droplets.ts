import { navy, paper, shadow, sun, water } from "./colors";
import { drawStrip, drawWord, letterShade, scraps } from "./lettering";
import { bezier, brush, fill, fillEdge, fillEllipse, inside, type Canvas, type Point } from "./shapes";
import type { LinkState } from "./words";

export type DropletName = "countdown" | "applyBy" | "apply";

/** The words on the droplets, which depend on the date. */
export type DropletText = {
  /** Days left, or two short lines once the event has started */
  countdown: { number: string; unit: string } | { lines: [string, string] };
  applyBy: string;
};

type Bead = { x: number; y: number; size: number; turn: number };

/** Each droplet is drawn in units of its own. A scene places it by its splash. */
export type Droplet = {
  splash: Point;
  /** Size and lean of the splash */
  crown: number;
  lean: number;
  middle: Point;
  outline: Point[];
  rim: number;
  /** How far the light side is moved off the shaded one */
  light: number;
  shine: Point[];
  shineWidth: number;
  badge: { x: number; y: number; size: number };
  beads: Bead[];
  /** Its own rhythm, in seconds */
  sway: number;
  drawFace: (c: Canvas, text: DropletText, sunlit: boolean) => void;
};

const bead = (x: number, y: number, size: number, turn: number): Bead => ({ x, y, size, turn });

/** The scrap behind a first letter: gold at rest, navy on a sunlit droplet. */
const firstLetter = (sunlit: boolean) => ({
  scraps: [sunlit ? scraps.navy : scraps.gold],
  shade: sunlit ? undefined : letterShade,
});

export const droplets: Record<DropletName, Droplet> = {
  countdown: {
    splash: [442, 706],
    crown: 50,
    lean: 0.2,
    middle: [258, 846],
    outline: bezier(
      [444, 700],
      [[416, 742], [414, 778], [418, 812]],
      [[428, 926], [344, 1000], [244, 994]],
      [[146, 988], [84, 914], [92, 826]],
      [[100, 738], [178, 684], [262, 690]],
      [[330, 696], [392, 718], [444, 700]],
    ),
    rim: 13,
    light: 15,
    shine: [[118, 838], [126, 778], [168, 732], [222, 717]],
    shineWidth: 19,
    badge: { x: 318, y: 734, size: 20 },
    beads: [bead(480, 756, 9, 2.6), bead(462, 792, 6, 2.8), bead(396, 662, 7, -0.2)],
    sway: 6.4,
    drawFace(c, { countdown }, sunlit) {
      if ("lines" in countdown) {
        drawStrip(c, countdown.lines[0], 252, 838, 46, -0.03, 270);
        drawStrip(c, countdown.lines[1], 260, 908, 46, 0.03, 250);
        return;
      }
      drawWord(c, countdown.number, 256, 852, 98, {
        cutOut: "all",
        padding: 0.09,
        scraps: [scraps.navy, sunlit ? scraps.cream : scraps.gold, scraps.navy],
      });
      drawStrip(c, countdown.unit, 256, 916, 37, 0.025);
    },
  },
  applyBy: {
    splash: [682, 618],
    crown: 54,
    lean: 0,
    middle: [900, 425],
    outline: bezier(
      [708, 592],
      [[726, 556], [744, 520], [742, 470]],
      [[732, 382], [766, 292], [858, 284]],
      [[920, 278], [978, 280], [1018, 304]],
      [[1062, 334], [1066, 420], [1054, 468]],
      [[1042, 514], [990, 530], [930, 528]],
      [[850, 528], [770, 540], [708, 592]],
    ),
    rim: 13,
    light: 13,
    shine: [[768, 398], [778, 346], [806, 318], [846, 306]],
    shineWidth: 15,
    badge: { x: 1006, y: 336, size: 20 },
    beads: [bead(652, 556, 9, -0.4), bead(630, 588, 6, -0.7), bead(778, 592, 6, 1)],
    sway: 5.6,
    drawFace(c, { applyBy }, sunlit) {
      drawWord(c, "Apply by", 902, 410, 52, firstLetter(sunlit));
      drawStrip(c, applyBy, 902, 462, 30, -0.02, 264);
    },
  },
  apply: {
    splash: [1326, 838],
    crown: 62,
    lean: -0.1,
    middle: [1640, 815],
    outline: bezier(
      [1350, 832],
      [[1430, 796], [1492, 716], [1614, 690]],
      [[1738, 664], [1858, 712], [1868, 802]],
      [[1878, 896], [1770, 950], [1656, 940]],
      [[1548, 930], [1470, 846], [1350, 832]],
    ),
    rim: 14,
    light: 17,
    shine: [[1530, 756], [1580, 724], [1650, 705], [1712, 704]],
    shineWidth: 20,
    badge: { x: 1794, y: 756, size: 26 },
    beads: [bead(1424, 766, 11, -1.1), bead(1396, 790, 6, -1.3), bead(1452, 896, 8, -2)],
    sway: 7.1,
    drawFace(c, _text, sunlit) {
      drawWord(c, "Apply", 1650, 860, 104, firstLetter(sunlit));
    },
  },
};

const center = (points: Point[]): Point => [
  points.reduce((sum, [x]) => sum + x, 0) / points.length,
  points.reduce((sum, [, y]) => sum + y, 0) / points.length,
];

/** A small drop in the air, pointing the way it flies. */
export function drawBead(c: Canvas, { x, y, size, turn }: Bead) {
  const outline = bezier(
    [0, -1.9],
    [[0.4, -0.8], [1, -0.3], [1, 0.25]],
    [[1, 1.25], [-1, 1.25], [-1, 0.25]],
    [[-1, -0.3], [-0.4, -0.8], [0, -1.9]],
  );
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(size, size);
  fill(c, outline, water.spray);
  c.restore();
}

/** The splash that stays below a droplet, frozen together with it. */
export function drawSplash(c: Canvas, { splash, lean }: Droplet, size: number) {
  const arms = [
    { x: -0.5, angle: -2.45, bend: -0.75, length: 1, width: 0.35 },
    { x: -0.2, angle: -1.9, bend: -0.5, length: 1.25, width: 0.37 },
    { x: 0.24, angle: -1.25, bend: 0.5, length: 1.15, width: 0.37 },
    { x: 0.52, angle: -0.75, bend: 0.75, length: 0.95, width: 0.35 },
  ];
  c.save();
  c.translate(...splash);
  c.rotate(lean);
  for (const { x, angle, bend, length, width } of arms) {
    const [reachX, reachY] = [Math.cos(angle) * length * 0.55, Math.sin(angle) * length * 0.55];
    const points: Point[] = [
      [x, 0.12],
      [x + reachX, reachY],
      [
        x + reachX + Math.cos(angle + bend) * length * 0.5,
        reachY + Math.sin(angle + bend) * length * 0.5,
      ],
    ];
    brush(c, points.map(([px, py]): Point => [px * size, py * size]), size * width, water.spray, 0, 0.95);
  }
  fillEllipse(c, 0, size * 0.14, size * 0.74, size * 0.22, water.spray);
  c.restore();
}

/** The round arrow that marks a droplet as a button, on phones too, where nothing hovers. */
function drawBadge(c: Canvas, { x, y, size }: Droplet["badge"]) {
  const arrow: Point[] = [
    [-0.55, -0.13],
    [0.05, -0.13],
    [0.05, -0.46],
    [0.6, 0],
    [0.05, 0.46],
    [0.05, 0.13],
    [-0.55, 0.13],
  ];
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  fillEllipse(c, 0, 0, 1, 1, navy);
  fill(c, arrow, paper.letter);
  c.restore();
}

/** `height` runs from 0 in the water to 1 in the air, and moves the shadow away. */
export function drawDroplet(c: Canvas, droplet: Droplet, text: DropletText, state: LinkState, height = 1) {
  const { outline, rim, light, shine, shineWidth, badge } = droplet;
  const { hover, pressed, focused } = state;
  const [tipX, tipY] = outline[0];
  const [middleX, middleY] = center(outline);
  const lift = height * (pressed ? 0.45 : 1 + hover * 0.45);
  fillEdge(c, outline, rim - 2, shadow, 24 * lift, 33 * lift);

  c.save();
  const scale = pressed ? 0.975 : 1 + 0.035 * hover;
  c.translate(tipX, tipY);
  c.scale(scale, scale);
  c.translate(-tipX, -tipY);
  if (focused) {
    fillEdge(c, outline, rim + 11, paper.cream);
    fillEdge(c, outline, rim + 4, navy);
  }
  fillEdge(c, outline, rim, hover > 0 ? paper.cream : sun.gold);

  const drawBody = (color: string, underside: string, sunlit: boolean) => {
    fill(c, outline, underside);
    inside(c, outline, () => {
      const lit = outline.map(([x, y]): Point => [
        middleX + (x - middleX) * 0.97 - light,
        middleY + (y - middleY) * 0.97 - light * 1.15,
      ]);
      fill(c, lit, color);
    });
    brush(c, shine, shineWidth, "#ffffff", 0.25, 0.3);
    droplet.drawFace(c, text, sunlit);
    drawBadge(c, badge);
  };
  if (hover < 1) drawBody("#edf6f6", "#a9d3e6", false);
  if (hover > 0) {
    // The sunlight spreads from the tip.
    c.beginPath();
    c.arc(tipX, tipY, 580 * hover, 0, Math.PI * 2);
    c.clip();
    if (pressed) drawBody(sun.shade, sun.deepShade, true);
    else drawBody(sun.gold, sun.shade, true);
  }
  c.restore();
}

/** Turns the droplet slightly around its tip, as if it hung there. `amount` 0 holds it still. */
export function sway(c: Canvas, { outline, sway: seconds, splash }: Droplet, time: number, amount: number) {
  const [x, y] = outline[0];
  const beat = (time * Math.PI * 2) / seconds;
  c.translate(x, y);
  c.rotate(0.008 * amount * Math.sin(beat + splash[0]));
  c.translate(-x, -y + 3 * amount * Math.sin(beat * 0.7 + splash[1]));
}

/** How far a bead floats up or down at a time. */
export const beadDrift = ({ splash }: Droplet, index: number, time: number) =>
  2.5 * Math.sin(time * 0.9 + index * 2 + splash[0]);

/** A droplet at rest: it hangs in the air over its frozen splash. */
export function drawHanging(c: Canvas, droplet: Droplet, text: DropletText, state: LinkState, time: number) {
  const motion = 1 - state.rest;
  drawSplash(c, droplet, droplet.crown);
  c.save();
  sway(c, droplet, time, motion);
  drawDroplet(c, droplet, text, state);
  c.restore();
  droplet.beads.forEach((item, i) => {
    drawBead(c, { ...item, y: item.y + beadDrift(droplet, i, time) * motion });
  });
}

/** The smooth mound the water rises to before it bursts. `size` runs from 0 to 1. */
export function drawSwell(c: Canvas, { splash, crown }: Droplet, size: number) {
  const [x, y] = splash;
  const width = crown * (1.25 + 0.45 * size);
  const height = crown * 1.15 * size;
  const mound = (scale: number, dx: number) => {
    const points: Point[] = [];
    for (let i = 0; i <= 24; i++) {
      const angle = (i / 24) * Math.PI;
      points.push([x + dx - Math.cos(angle) * width * scale, y + 14 - Math.sin(angle) ** 1.3 * height * scale]);
    }
    for (let i = 1; i < 12; i++) {
      const angle = (i / 12) * Math.PI;
      points.push([x + dx + Math.cos(angle) * width * scale, y + 14 + Math.sin(angle) * crown * 0.34 * scale]);
    }
    return points;
  };
  fill(c, mound(1, 0), water.pale);
  fill(c, mound(0.62, -crown * 0.22), water.spray);
}

/** One arm of a bursting splash: thick at the water, thin in the middle, round at its tip. */
export function drawArm(c: Canvas, x: number, y: number, angle: number, length: number, width: number, bend: number, color: string) {
  const at = (t: number): Point => [
    x + Math.cos(angle) * length * t + bend * length * t * t,
    y + Math.sin(angle) * length * t + Math.abs(bend) * length * 0.25 * t * t,
  ];
  const left: Point[] = [];
  const right: Point[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const [px, py] = at(t);
    const [qx, qy] = at(t + 0.02);
    const side = Math.atan2(qy - py, qx - px) + Math.PI / 2;
    const half = width * (0.5 * (1 - t) ** 1.7 + 0.1);
    left.push([px + Math.cos(side) * half, py + Math.sin(side) * half]);
    right.push([px - Math.cos(side) * half, py - Math.sin(side) * half]);
  }
  fill(c, [...left, ...right.reverse()], color);
  fillEllipse(c, ...at(1), width * 0.17, width * 0.17, color);
}

