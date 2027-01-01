import { mixed } from "@/lib/falcon/ink";
import { smooth, type Canvas, type Point } from "@/lib/river/shapes";
import { drawHead, headOutlines, turnHead, type Gaze, type HeadTurn } from "./head";
import { clockwise, coat, ellipse, Pen, traceAll } from "./pen";
import { outlineOf, paintBand, tube, type Tube } from "./tube";

/** The view is from above, as it climbs down: front and back, and the left and right side of the picture. */
export type PawName = "frontLeft" | "frontRight" | "backLeft" | "backRight";

/** How far down a paw is from its usual spot under the body, and how high it's lifted, 0 to 1 */
export type Paw = { reach: number; lift: number };

export type PantherPose = {
  paws: Record<PawName, Paw>;
  /** 1 is its usual length. The back stretches out in a leap, and gathers before it. */
  length: number;
  /** 1 at the top of a leap. Its shadow falls farther away then. */
  air: number;
  /** In seconds, for its breath and its tail */
  time: number;
  /** 1 for open eyes, 0 for a content smile */
  eyes: number;
  gaze: Gaze;
  head: HeadTurn;
};

type Side = -1 | 1;
type Limb = { side: Side; slices: Tube; paw: PawShape };
type PawShape = { at: (along: number, across: number) => Point; outlines: Point[][] };

const SHADOW = "rgba(62, 38, 86, 0.42)";
const HEAD_SIZE = 1.36;
const TAIL_START = -610;

/** The spine isn't quite straight. That's how far it lies from the middle. */
const spineAt = (y: number) => 16 * Math.sin(0.028 + y * 0.004) - 13 * Math.exp(-(((y + 420) / 260) ** 2));

/** A pad and four toes that point along `angle` */
function pawAt(x: number, y: number, angle: number, size: number): PawShape {
  const [cos, sin] = [Math.cos(angle) * size, Math.sin(angle) * size];
  const at = (along: number, across: number): Point => [x + cos * along - sin * across, y + sin * along + cos * across];
  const round = (along: number, across: number, length: number, width: number) =>
    clockwise(ellipse(along, across, length, width, 26).map(([a, b]) => at(a, b)));
  return {
    at,
    outlines: [round(-4, 0, 42, 47), round(24, -37, 25, 15.5), round(38, -13.5, 27, 16), round(38, 13.5, 27, 16), round(24, 37, 25, 15.5)],
  };
}

function drawToes(pen: Pen, { at }: PawShape, size: number) {
  for (const across of [-26, 0, 26]) {
    const back = Math.abs(across);
    pen.shine([at(26 - back * 0.16, across * 0.92), at(44 - back * 0.18, across), at(58 - back * 0.3, across * 1.03)], 6 * size, 0.3, 0.3);
  }
}

/**
 * The Sacramento City College cougar, seen from above as it climbs down head first. In its own units the spine
 * is at 0, and the shoulders are at 0 too, with the tail above them and the front paws below.
 */
export function drawPanther(c: Canvas, { paws, length, air, time, eyes, gaze, head }: PantherPose) {
  const pen = new Pen(c);
  const breath = Math.sin(time * 1.8);
  const onBody = (x: number, y: number): Point => [spineAt(y) + x * (1 + 0.014 * breath), y < 0 ? y * length : y];

  const frontLeg = (side: Side, { reach, lift }: Paw): Limb => {
    const [pawX, pawY] = [side * (206 + 22 * lift), 292 + reach];
    const [x, y] = onBody(side * 142, -34 + reach * 0.1);
    const straight = smooth((pawY - 120) / 320);
    const elbowX = x + side * mixed(128, 34, straight) + (pawX - x) * 0.35;
    const elbowY = mixed(y, pawY, 0.46) - mixed(26, 0, straight);
    return {
      side,
      slices: tube([
        [x - side * 26, y - 40, 74],
        [mixed(x, elbowX, 0.6), mixed(y, elbowY, 0.45), 78],
        [elbowX, elbowY, 62],
        [mixed(elbowX, pawX, 0.66), mixed(elbowY, pawY, 0.58), 49],
        [pawX, pawY - 14, 46],
        [pawX, pawY + 8, 45],
      ]),
      paw: pawAt(pawX, pawY + 22, 1.57 - side * 0.06 * (1 - straight), 1.12),
    };
  };
  const backLeg = (side: Side, { reach, lift }: Paw): Limb => {
    const [pawX, pawY] = [side * (192 + 16 * lift), -288 + reach];
    const [x, y] = onBody(side * 58, -572);
    const straight = smooth((pawY - y - 132) / 300);
    const [kneeX, kneeY] = [x + side * mixed(104, 138, straight), y + mixed(60, 172, straight)];
    return {
      side,
      slices: tube([
        [x, y - 10, 66],
        [mixed(x, kneeX, 0.7), mixed(y, kneeY, 0.45), mixed(82, 96, straight)],
        [kneeX, kneeY, mixed(70, 82, straight)],
        [mixed(kneeX, pawX, 0.75), mixed(kneeY, pawY, 0.62), mixed(46, 52, straight)],
        [pawX, pawY + 6, 39],
      ]),
      paw: pawAt(pawX, pawY + 16, 1.57 - side * 0.2 * (1 - straight), 0.96),
    };
  };
  const limbs = {
    backLeft: backLeg(-1, paws.backLeft),
    backRight: backLeg(1, paws.backRight),
    frontLeft: frontLeg(-1, paws.frontLeft),
    frontRight: frontLeg(1, paws.frontRight),
  };

  const tailRoot = onBody(0, -640)[0];
  const tail = tube(
    Array.from({ length: 8 }, (_, i): [number, number, number] => {
      const t = i / 7;
      const curl = 150 * Math.sin(t * 2.5) * t ** 1.1 - 120 * t ** 2.6;
      const swing = t ** 1.4 * (40 * Math.sin(time * 1.1 - t * 1.8) + 16 * Math.sin(0.628 - t * 2));
      return [tailRoot + curl + swing, TAIL_START * length - 520 * t, mixed(44, 27, t)];
    }).reverse(),
  );
  const [tip] = tail;
  const trunk = (widths: [y: number, half: number][], swell = 0) =>
    tube(widths.map(([y, half]) => [...onBody(0, y), half * (1 + swell * breath)]));
  const body = trunk(
    [[-655, 56], [-628, 104], [-560, 134], [-470, 138], [-370, 132], [-260, 138], [-150, 158], [-60, 172], [30, 150]],
    0.02,
  );
  const shoulders = trunk([
    [-214, 30], [-200, 84], [-160, 142], [-95, 184], [-20, 200], [50, 184], [120, 146], [190, 120], [230, 110],
  ]);

  const limbOutlines = ({ slices, paw }: Limb) => [outlineOf(slices), ...paw.outlines];
  const outlines = {
    tail: [outlineOf(tail), clockwise(ellipse(tip.x, tip.y, 27, 27, 14))],
    backLeft: limbOutlines(limbs.backLeft),
    backRight: limbOutlines(limbs.backRight),
    body: [outlineOf(body)],
    frontLeft: limbOutlines(limbs.frontLeft),
    frontRight: limbOutlines(limbs.frontRight),
    shoulders: [outlineOf(shoulders)],
  };
  const turned = turnHead(head);
  const [headX, headY] = [spineAt(210) * 0.55 + 4, 226 + 3 * breath];
  const headEdges = headOutlines(turned).map((outline) =>
    clockwise(outline.map(([x, y]): Point => [headX + x * HEAD_SIZE, headY + y * HEAD_SIZE])),
  );

  // Its shadow on the bark, then a line of gold light around all of it. The head stands out the farthest.
  const bodyEdges = Object.values(outlines).flat();
  const shifted = (edges: Point[][], dx: number, dy: number) => edges.map((edge) => edge.map(([x, y]): Point => [x + dx, y + dy]));
  traceAll(c, [
    ...shifted(bodyEdges, -42 - 70 * air, 34 + 60 * air),
    ...shifted(headEdges, -46 - 70 * air, 40 + 60 * air),
  ]);
  c.fillStyle = SHADOW;
  c.fill();
  const everything = [...bodyEdges, ...headEdges];
  c.lineJoin = "round";
  c.strokeStyle = coat.gold;
  c.lineWidth = 13;
  traceAll(c, everything);
  c.stroke();
  c.lineWidth = 11;
  traceAll(c, everything, 5, -3);
  c.stroke();

  /** Paints a part, and its shadow on the parts below it. */
  const below: Point[][] = [];
  const paintPart = (name: keyof typeof outlines, [dx, dy]: Point, details: () => void) => {
    const part = outlines[name];
    if (below.length) paintInside(c, below, () => fillAll(c, part, coat.darkest, dx, dy));
    fillAll(c, part, coat.maroon);
    paintInside(c, part, details);
    below.push(...part);
  };
  const paintLimb = (name: PawName, shadow: Point, toeSize: number) => {
    paintPart(name, shadow, () => shadeLimb(pen, limbs[name]));
    drawToes(pen, limbs[name].paw, toeSize);
  };

  paintPart("tail", [0, 0], () => {
    paintBand(pen, tail, { color: coat.dark, from: -1, to: -0.1 });
    paintBand(pen, tail, { color: coat.light, from: 1, to: 0.35, start: 0.05, end: 0.95 });
    pen.blob([[tip.x - 40, tip.y - 40], [tip.x, tip.y - 30], [tip.x - 3, tip.y + 20], [tip.x - 40, tip.y + 20]], coat.dark);
  });
  paintLimb("backLeft", [-14, 16], 0.96);
  paintLimb("backRight", [-14, 16], 0.96);

  paintPart("body", [-18, 16], () => {
    shadeTrunk(pen, body, { dark: -0.42, darkest: -0.76, light: 0.34, bright: 0.76, brightTo: 0.8 });
    paintBand(pen, body, { color: coat.dark, from: -0.1, to: 0.05, start: 0.06, grow: 0.4, thin: 0 });
    for (const [name, side] of [["backLeft", -1], ["backRight", 1]] as const) {
      const [x, y] = onBody(side * 62, -560 + paws[name].reach * 0.12);
      const hip: Point[] = [[-26, -46], [8, -50], [26, -10], [20, 50], [2, 84], [-8, 20]];
      pen.blob(hip.map(([dx, dy]) => [x + side * dx, y + dy]), side < 0 ? coat.maroon : coat.bright);
    }
  });
  pen.shine([onBody(-104, -560), onBody(-128, -470), onBody(-124, -390)], 10);
  pen.shine([onBody(110, -566), onBody(132, -480), onBody(126, -396)], 10);

  paintLimb("frontLeft", [-18, 18], 1.12);
  paintLimb("frontRight", [-18, 18], 1.12);

  paintPart("shoulders", [-20, 16], () => {
    shadeTrunk(pen, shoulders, { dark: -0.36, darkest: -0.74, light: 0.42, bright: 0.8, brightTo: 0.75 });
    // The shoulder blades slide along with the front paws.
    for (const [name, side] of [["frontLeft", -1], ["frontRight", 1]] as const) {
      const slide = -46 + Math.max(-170, Math.min(170, paws[name].reach)) * 0.2;
      const blade = (points: Point[], color: string) => pen.blob(points.map(([x, y]) => onBody(side * x, y + slide)), color);
      blade([[30, -104], [74, -96], [112, -40], [120, 30], [100, 86], [78, 96], [88, 30], [74, -36]], coat.darkest);
      blade([[30, -100], [62, -92], [88, -36], [94, 28], [78, 92], [56, 70], [44, 0], [30, -60]], side < 0 ? coat.maroon : coat.light);
      const glint: Point[] = [[58, -88], [72, -70], [86, -20], [88, 34], [78, 64], [74, 10], [66, -46]];
      blade(side < 0 ? glint.map(([x, y]) => [x - 24, y]) : glint, side < 0 ? coat.light : coat.bright);
    }
    paintBand(pen, shoulders, { color: coat.dark, from: -0.09, to: 0.06, end: 0.62, grow: 0.3, thin: 0.5 });
  });
  for (const [name, side] of [["frontLeft", -1], ["frontRight", 1]] as const) {
    const slide = paws[name].reach * 0.1;
    const edge: Point[] = [[96, -150], [150, -112], [184, -44], [186, 10]];
    pen.shine(edge.map(([x, y]) => onBody(side * x, y + slide)), 10, 0.4, 0.7);
  }

  paintInside(c, below, () => {
    fillAll(c, headEdges, coat.darkest, -22, -14);
    fillAll(c, headEdges, coat.darkest, -26, 26);
  });
  c.save();
  c.translate(headX, headY);
  c.scale(HEAD_SIZE, HEAD_SIZE);
  drawHead(pen, turned, eyes, gaze);
  c.restore();
}

function fillAll(c: Canvas, outlines: Point[][], color: string, dx = 0, dy = 0) {
  traceAll(c, outlines, dx, dy);
  c.fillStyle = color;
  c.fill();
}

function paintInside(c: Canvas, outlines: Point[][], draw: () => void) {
  c.save();
  traceAll(c, outlines);
  c.clip();
  draw();
  c.restore();
}

/** The sun is on the right, so the left legs are darker. */
function shadeLimb(pen: Pen, { side, slices, paw }: Limb) {
  if (side < 0) {
    paintBand(pen, slices, { color: coat.dark, from: -1, to: -0.05, grow: 0, thin: 0.1 });
    paintBand(pen, slices, { color: coat.darkest, from: -1, to: -0.52, start: 0.08, grow: 0.3 });
    paintBand(pen, slices, { color: coat.light, from: 1, to: 0.5, start: 0.1, end: 0.8, grow: 0.3, thin: 0.5 });
  } else {
    paintBand(pen, slices, { color: coat.dark, from: -1, to: -0.3, grow: 0, thin: 0.1 });
    paintBand(pen, slices, { color: coat.darkest, from: -1, to: -0.66, start: 0.2, end: 0.95, grow: 0.4, thin: 0.3 });
    paintBand(pen, slices, { color: coat.light, from: 1, to: 0.2, start: 0.05, end: 0.95, grow: 0.3, thin: 0.4 });
    paintBand(pen, slices, { color: coat.bright, from: 1, to: 0.68, start: 0.14, end: 0.7, grow: 0.4, thin: 0.5 });
  }
  pen.blob([paw.at(-60, 60), paw.at(-50, 18), paw.at(-6, 14), paw.at(24, 26), paw.at(60, 30), paw.at(60, 70)], coat.dark);
}

type TrunkShade = { dark: number; darkest: number; light: number; bright: number; brightTo: number };

function shadeTrunk(pen: Pen, slices: Tube, { dark, darkest, light, bright, brightTo }: TrunkShade) {
  paintBand(pen, slices, { color: coat.dark, from: -1, to: dark, grow: 0.08, thin: 0 });
  paintBand(pen, slices, { color: coat.darkest, from: -1, to: darkest, start: 0.1, grow: 0.3, thin: 0 });
  paintBand(pen, slices, { color: coat.light, from: 1, to: light, start: 0.04, grow: 0.3, thin: 0 });
  paintBand(pen, slices, { color: coat.bright, from: 1, to: bright, start: 0.18, end: brightTo, grow: 0.4, thin: 0.4 });
}
