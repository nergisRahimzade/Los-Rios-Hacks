import { mixed } from "@/lib/falcon/ink";
import { clamp01, smooth, type Point } from "@/lib/river/shapes";
import { coat, ellipse, mirrored, rounded, type Bend, type Pen } from "./pen";

/** Both sides from the right one. The first and the last point lie on the middle line. */
const symmetric = (right: Point[]) => rounded([...mirrored(right).reverse(), ...right.slice(1, -1)], 8);

const skull = symmetric([
  [0, -68], [30, -67], [58, -58], [82, -38], [94, -10], [96, 16], [88, 40], [75, 57], [67, 74], [60, 94], [44, 110], [20, 118], [0, 119],
]);
const muzzle = symmetric([[0, 56], [28, 54], [54, 64], [66, 84], [56, 103], [30, 115], [0, 117]]);
const rightEar = rounded([[52, -54], [58, -78], [76, -92], [97, -90], [109, -72], [107, -48], [92, -26]], 8);
const leftEar = mirrored(rightEar);

/** The skull's edge from the temple to the chin. Above it, the head runs on into the neck. */
const cheeks = [-1, 1].map((side) =>
  skull
    .filter(([x, y]) => x * side > 0 && y > -44)
    .sort((a, b) => a[1] - b[1])
    .filter((_, i) => i % 3 === 0),
);

const eye = { x: 47, y: 12, radius: 17 };

/** The head hangs forward as the panther climbs down, so the top of it shows and it never looks like a flat mask. */
const TIP = 0.3;

const EARS_BEHIND = -46;

/** How far each point of the face stands out toward the viewer */
function faceDepth(x: number, y: number) {
  const down = (y + 5) / (y < 0 ? 80 : 126);
  const edge = 1 - (x / 99) ** 2 - down * down;
  const nose = 26 * Math.exp(-((x / 36) ** 2) - ((y - 66) / 30) ** 2);
  return 80 * Math.sqrt(Math.max(0, edge)) + nose - 95 * clamp01(-y / 72) ** 1.6 * (1 - 0.5 * clamp01(edge));
}

const muzzleDepth = (x: number, y: number) => 88 - 32 * (x / 66) ** 2 - 24 * ((y - 78) / 39) ** 2;

export type HeadTurn = [sideways: number, down: number];

/** Where the points of each part go when the head turns, in radians */
export function turnHead([sideways, down]: HeadTurn) {
  const [cosY, sinY] = [Math.cos(sideways), Math.sin(sideways)];
  const [cosP, sinP] = [Math.cos(TIP + down), Math.sin(TIP + down)];
  const turned = (depth: (x: number, y: number) => number): Bend => ([x, y]) => {
    const z = depth(x, y);
    return [x * cosY + z * sinY, y * cosP + (z * cosY - x * sinY) * sinP - 6];
  };
  const face = turned(faceDepth);
  const snout = turned(muzzleDepth);
  /** From the eyes down, the shape of the forehead flows into the muzzle. */
  const profile: Bend = (point) => {
    const [a, b, t] = [face(point), snout(point), smooth((point[1] - 30) / 30)];
    return [mixed(a[0], b[0], t), mixed(a[1], b[1], t)];
  };
  return { face, snout, profile, ear: turned(() => EARS_BEHIND) };
}

type Turned = ReturnType<typeof turnHead>;

export const headOutlines = ({ ear, profile, snout }: Turned) => [
  leftEar.map(ear),
  rightEar.map(ear),
  skull.map(profile),
  muzzle.map(snout),
];

/** Draws something on both sides of the face. The sun is on the right. */
function onBothSides(draw: (side: (points: Point[]) => Point[], lit: boolean) => void) {
  draw(mirrored, false);
  draw((points) => points, true);
}

export type Gaze = [across: number, down: number];

/** `open` is 1 for open eyes and 0 for a content smile. `gaze` is where the eyes look, -1 to 1 each way. */
export function drawHead(pen: Pen, turned: Turned, open: number, gaze: Gaze) {
  drawEars(pen, turned);
  drawForehead(pen, turned, open > 0.12);
  drawMuzzle(pen, turned);
  pen.bend = turned.profile;
  pen.blob([[-17, -26], [0, -40], [17, -26], [20, 0], [23, 34], [26, 60], [0, 68], [-26, 60], [-23, 34], [-20, 0]], coat.light);
  pen.blob([[6, -28], [15, -22], [18, 4], [21, 36], [23, 58], [12, 58], [10, 30], [7, 0]], coat.bright);
  pen.bend = turned.face;
  onBothSides((side, lit) => {
    drawEye(pen, side, lit, smooth(open), gaze);
    pen.blob(side([[33, -20], [36, -26], [45, -29], [54, -24], [51, -17.5], [41, -16]]), lit ? coat.gold : coat.dimGold);
  });
  drawNoseAndMouth(pen, turned, open);
}

function drawEars(pen: Pen, { ear }: Turned) {
  pen.c.lineJoin = "round";
  pen.bend = ear;
  for (const outline of [leftEar, rightEar]) pen.stroke(outline, 8, coat.gold);
  pen.fill(leftEar, coat.dark);
  pen.fill(rightEar, coat.maroon);
  onBothSides((side, lit) => {
    pen.blob(side([[63, -52], [67, -71], [79, -81], [92, -79], [100, -67], [97, -47], [86, -34]]), coat.darkest);
    pen.blob(side([[73, -52], [76, -65], [84, -71], [92, -66], [92, -52], [85, -42]]), lit ? "#a03540" : "#7c2437");
  });
}

function drawForehead(pen: Pen, { snout, profile, face }: Turned, eyesOpen: boolean) {
  pen.bend = snout;
  pen.stroke(muzzle, 9, coat.gold);
  pen.bend = profile;
  for (const cheek of cheeks) pen.shine(cheek, 10, 0.12, 0);
  pen.fill(skull, coat.maroon);
  pen.inside(skull, () => {
    pen.bend = face;
    pen.blob([[-34, -90], [-48, -50], [-60, -20], [-66, 14], [-56, 46], [-46, 76], [-34, 120], [-120, 120], [-120, -90]], coat.dark);
    pen.blob([[36, -90], [56, -50], [72, -18], [74, 16], [64, 42], [54, 64], [120, 60], [120, -90]], coat.light);
    onBothSides((side, lit) => {
      if (!eyesOpen) return;
      pen.blob(side([[21, 30], [21, 10], [28, -6], [46, -13], [64, -8], [74, 6], [70, 26], [52, 36], [34, 36]]), lit ? "#7a2030" : "#5c162b");
    });
    pen.blob([[-4, -76], [4, -76], [3, -54], [0, -44], [-3, -54]], coat.dark);
    onBothSides((side) => pen.blob(side([[17, -74], [25, -72], [23, -52], [17, -39], [15, -54]]), coat.dark));
  });
}

function drawMuzzle(pen: Pen, { snout }: Turned) {
  pen.bend = snout;
  pen.fill(muzzle, coat.maroon);
  pen.inside(muzzle, () => {
    pen.blob([[-44, 92], [0, 96], [44, 92], [40, 124], [-40, 124]], "#8a2a3a");
    pen.blob([[2, 100], [34, 96], [34, 124], [2, 124]], "#a03540");
    onBothSides((side, lit) =>
      pen.blob(side([[0, 60], [28, 56], [54, 66], [64, 86], [52, 101], [24, 106], [0, 98]]), lit ? "#b8474a" : "#a03540"),
    );
  });
}

/** Round and golden, under a soft, level lid */
function drawEye(pen: Pen, side: (points: Point[]) => Point[], lit: boolean, open: number, [across, down]: Gaze) {
  if (open < 0.12) {
    pen.brush(side([[26, 23], [34, 11], [47, 5], [60, 8], [71, 20]]), 7.5, coat.black, 0.25, 0.25);
    return;
  }
  pen.brush(side([[36, 20], [29, 27], [25, 38]]), 7, coat.black, 0, 0.9);
  const [[x, y]] = side([[eye.x, eye.y]]);
  const [irisX, irisY] = [x + across * 7.5, y + down * 6];
  const ball = ellipse(x, y, eye.radius);
  pen.fill(ellipse(x, y, eye.radius + 4.5), coat.black);
  pen.fill(ball, "#f7dc9a");
  pen.inside(ball, () => {
    pen.fill(ellipse(irisX, irisY, 13.5), "#dfa338");
    pen.fill(ellipse(irisX, irisY + 5, 10, 6), "#efc25a");
    pen.fill(ellipse(irisX, irisY, 7.4, 8.2), coat.black);
    pen.fill(ellipse(irisX + 3.2, irisY - 3, 2.7), "#fff6e6");
  });
  const inner = mixed(26, 3.5 + down * 3, open);
  const outer = mixed(24, 3 + down * 3, open);
  pen.inside(ellipse(x, y, eye.radius + 5.2), () => {
    const lid: Point[] = [[20, -20], [20, inner + 4], [34, inner - 0.5], [47, inner - 3.5], [60, outer - 1], [76, outer + 3], [76, -20]];
    pen.fill(side(lid), lit ? coat.maroon : "#7a2131");
  });
  pen.brush(side([[25, inner + 8], [33, inner], [47, inner - 4], [61, outer - 1.5], [71, outer + 5]]), 6.5, coat.black, 0.2, 0.3);
}

function drawNoseAndMouth(pen: Pen, { snout }: Turned, open: number) {
  pen.bend = snout;
  pen.blob([[-24, 60], [-13, 56], [0, 58], [13, 56], [24, 60], [21, 70], [10, 79], [0, 83], [-10, 79], [-21, 70]], coat.gold);
  onBothSides((side) => {
    pen.blob(side([[8, 68], [14, 66], [17, 70], [12, 74]]), coat.darkest);
    pen.shine(side([[0, 82], [2, 90], [13, 97], [29, 98], [43, mixed(90, 94, open)], [50, mixed(80, 88, open)]]), 4.4, 0.05, 0.4);
    for (const [[x, y]] of [[32, 77], [43, 79], [36, 87]].map((spot) => side([spot as Point]))) pen.fill(ellipse(x, y, 1.6), coat.gold);
    pen.shine(side([[46, 78], [72, 71], [96, 76]]), 2.4, 0.1, 0.85);
    pen.shine(side([[47, 85], [74, 88], [96, 98]]), 2.4, 0.1, 0.85);
  });
}
