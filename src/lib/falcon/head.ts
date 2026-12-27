import type { Canvas } from "@/lib/river/shapes";
import { Camera, type Spot } from "./camera";
import { mixed, paint, paintEdge, plumage, trace, TURN } from "./ink";

/** Turns the outline of an SVG path into points. It knows M, L, C and Z, with a space or a comma between numbers. */
function pathPoints(path: string) {
  const parts = path.match(/[A-Z]|-?\d*\.?\d+/g)!;
  const points: number[][] = [];
  let i = 0;
  let command = "";
  let from = [0, 0];
  const next = () => [Number(parts[i++]), Number(parts[i++])];
  while (i < parts.length) {
    if (/[A-Z]/.test(parts[i])) command = parts[i++];
    if (command === "Z") continue;
    if (command !== "C") {
      points.push((from = next()));
      continue;
    }
    const [start, a, b, end] = [from, next(), next(), next()];
    for (let step = 1; step <= 8; step++) {
      const t = step / 8;
      const u = 1 - t;
      points.push([0, 1].map((k) => u ** 3 * start[k] + 3 * u * u * t * a[k] + 3 * u * t * t * b[k] + t ** 3 * end[k]));
    }
    from = end;
  }
  return points;
}

/** The head follows the logo of the Folsom Lake College Falcons shape for shape, on its 200 by 200 grid. */
const logo = {
  head: pathPoints(
    "M39 39.5C88 42 150 53 174.5 81.5C186 85 197 94 197 106C197 121 183 131 167.3 135.6C169.8 130 169 126 165.5 123L39.5 169.4L44.6 158.4L3 164.6L50 128L10 132.6L68.4 111L59 124.6L115 104.2L59 83.8L68.6 97.6L10 75.4L50 80.6L3.4 44L45 50.6Z",
  ),
  blue: [
    "M90 62C116 64 145 74 168.5 83.6L159 88C137 81.4 114 71.6 90 62Z",
    "M65.4 57.8L106.4 91.8L61 74.6L68.6 68Z",
    "M61 133.2L106.4 116.4L65.6 150L68.6 140Z",
    "M110 74.6L124 80L122.6 82.6L110 78.6Z",
    "M111 84L122.6 84C122.6 90 124.6 95 128.6 99C120 99.6 114 92 111 84Z",
  ].map(pathPoints),
  /** The brow's glint and the eye */
  white: [
    "M86 65.8L104.6 72.4C103.6 75.6 104 79 105 81.8Z",
    "M129.6 81.6L136.2 83.6C135.2 88 136.6 92 140.2 94.8L135 95C129.8 94.6 128 88 129.6 81.6Z",
    "M142.5 86.6L152.2 90.4C148 92.8 143.6 93 142.4 89.4Z",
  ].map(pathPoints),
  beak: pathPoints(
    "M144 102.5C155 98 166 94.4 177 90C184.4 90 191 98 191 106C191 115 184 122 176 127L174.3 127C174 113 160 104.6 144 102.5Z",
  ),
  beakShade: [[150, 103], [167, 100.5], [181, 112], [183.4, 123.4], [176, 131], [166, 131]],
  nostril: pathPoints("M172.5 95.4L176.6 93C179.4 92.8 180.8 95 180.5 97L177.5 97Z"),
};

const WHITE = "#fffaf0";
const SIZE = 0.74;
const TILT = 12 * (Math.PI / 180);

/** A point of the logo, as it sits on the falcon's neck */
function onNeck(x: number, y: number) {
  const [ahead, down] = [(x - 197) * SIZE, (y - 106) * SIZE];
  return [
    1105 + ahead * Math.cos(TILT) - down * Math.sin(TILT),
    303.6 + ahead * Math.sin(TILT) + down * Math.cos(TILT),
  ];
}

/** The skull under the drawing: along the logo, its middle, half its height, and half its width */
const skull = [
  [0, 104, 60, 26], [60, 104, 56, 31], [110, 97, 45, 34], [145, 97, 40, 28], [165, 101, 34, 19], [182, 107, 22, 9], [197, 106, 4, 1.5],
];

function skullAt(x: number) {
  const along = Math.max(0, Math.min(196.9, x));
  const i = skull.findIndex(([start]) => start > along);
  const [a, b] = [skull[i - 1], skull[i]];
  const t = (along - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((k) => mixed(a[k], b[k], t));
}

/** Where a point of the logo lies on one side of the skull. The wind ruffles the spikes at the back. */
function onSkull(side: number, time: number, wind: number) {
  return ([x, y]: number[]): Spot => {
    const [middle, half, width] = skullAt(x);
    const out = width * Math.sqrt(Math.max(0, 1 - ((y - middle) / half) ** 2));
    const loose = Math.max(0, Math.min(1, (62 - x) / 50));
    const [ahead, down] = onNeck(x, y + loose * wind * 1.5 * Math.sin(time * 14 + x * 0.05 + y * 0.09));
    return [ahead, down, side * out * SIZE];
  };
}

/** The smallest outline around all the points */
export function hull(points: number[][]) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: number[][]) => {
    const kept: number[][] = [];
    for (const point of list) {
      while (kept.length > 1) {
        const [a, b] = kept.slice(-2);
        if ((b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0]) > 0) break;
        kept.pop();
      }
      kept.push(point);
    }
    return kept.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/** The logo laid over a rounded skull. From the side it looks exactly like the logo. */
export function drawHead(c: Canvas, camera: Camera, time: number, wind: number) {
  const { black, blue, deep, creamShade } = plumage;
  const seen = (points: number[][], side: number) => points.map(onSkull(side, time, wind)).map((spot) => camera.see(spot));

  // From behind, the back of the head hides the face.
  if (camera.faces([1090, 290, 0], [0.27, 0, 0.96]) < 0) {
    drawNape(c, camera, time, wind);
    return;
  }

  paint(c, seen(logo.head, -1), black);
  const rings = [84, 100, 115, 130, 148].map((x) => {
    const [middle, half, width] = skullAt(x);
    return Array.from({ length: 16 }, (_, i) => {
      const angle = (i / 16) * TURN;
      const [ahead, down] = onNeck(x, middle + half * (x > 125 ? 0.72 : 0.88) * Math.sin(angle));
      return camera.see([ahead, down, width * 0.9 * SIZE * Math.cos(angle)]);
    });
  });
  for (let i = 1; i < rings.length; i++) {
    paintEdge(c, hull([...rings[i - 1], ...rings[i]]), 0.2 * rings[i][0][2], black);
  }

  // The far cheek shows only when the nose turns toward the viewer.
  if (camera.faces([1090, 290, 0], [0.6, 0, -0.8]) >= 0) {
    paint(c, seen(logo.beak, -1), creamShade);
    paint(c, seen(logo.blue[0], -1), deep);
  }
  paint(c, seen(logo.head, 1), black);
  for (const shape of logo.blue) paint(c, seen(shape, 1), blue);
  for (const shape of logo.white) paint(c, seen(shape, 1), WHITE);
  const beak = seen(logo.beak, 1);
  paint(c, beak, WHITE);
  c.save();
  trace(c, beak);
  c.clip();
  paint(c, seen(logo.beakShade, 1), creamShade);
  c.restore();
  paint(c, seen(logo.nostril, 1), black);
}

/** A spot around the skull. `angle` 0 is the crown, and a quarter turn is the near side. */
function aroundSkull(x: number, angle: number, size = 1): Spot {
  const [middle, half, width] = skullAt(x);
  const [ahead, down] = onNeck(x, middle - half * size * Math.cos(angle));
  return [ahead, down, width * size * SIZE * Math.sin(angle)];
}

/** The back of the head, from the beak to the neck, with rows of short feathers that point backward */
function drawNape(c: Canvas, camera: Camera, time: number, wind: number) {
  const { black, blue, deep } = plumage;
  const ring = (x: number) => Array.from({ length: 20 }, (_, i) => camera.see(aroundSkull(x, (i / 20) * TURN, 0.94)));
  const rings = [160, 145, 125, 105, 85, 62].map(ring);
  for (let i = 1; i < rings.length; i++) {
    paintEdge(c, hull([...rings[i - 1], ...rings[i]]), 0.2 * rings[i][0][2], black);
  }
  [150, 128, 104, 80, 56, 34].forEach((x, row) => {
    for (let k = -3; k <= 3; k++) {
      const angle = (k + (row % 2 ? 0.5 : 0)) * 0.46;
      if (Math.abs(angle) > 1.45) continue;
      const tip = angle + 0.03 * wind * Math.sin(time * 14 + k * 2 + row);
      const shape = [[x + 12, angle - 0.1], [x + 12, angle + 0.1], [x - 2, angle + 0.17], [x - 19, tip], [x - 2, angle - 0.17]];
      const at = shape.map(([along, around]) => camera.see(aroundSkull(along, around)));
      paint(c, at, deep);
      paint(c, [at[0], at[3], at[4]], blue);
    }
  });
}
