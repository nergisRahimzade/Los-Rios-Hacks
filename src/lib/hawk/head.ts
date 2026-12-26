import type { Spot } from "@/lib/falcon/camera";
import { hull } from "@/lib/falcon/head";
import { mixed } from "@/lib/falcon/ink";
import { spline } from "@/lib/river/shapes";
import { area, type Frame } from "./frame";
import { plumage } from "./plumage";

type Corner = [x: number, y: number, sharp?: 1];

/** A closed outline, smooth except at the corners marked with 1 */
function outline(corners: Corner[]) {
  const first = corners.findIndex(([, , sharp]) => sharp);
  const around = [...corners.slice(first), ...corners.slice(0, first), corners[first]];
  const points: number[][] = [];
  let run: number[][] = [];
  for (const [x, y, sharp] of around) {
    run.push([x, y]);
    if (!sharp || run.length < 2) continue;
    points.push(...spline(run, 5).slice(0, -1));
    run = [[x, y]];
  }
  return points;
}

/** A line through points that go from left to right */
function line(points: number[][]) {
  return (x: number) => {
    const i = Math.max(1, points.findIndex(([end], k) => end >= x || k === points.length - 1));
    const [a, b] = [points[i - 1], points[i]];
    return mixed(a[1], b[1], (x - a[0]) / (b[0] - a[0]));
  };
}

/*
 * The head is one round solid with the shape of the Cosumnes River College logo, in the sketch's pixels: its top
 * and its bottom as seen from the side, and half its width.
 */
const top = line(spline([[106, 424], [109, 416], [118, 404], [142, 387], [181, 370], [222, 358], [276, 346], [326, 336], [396, 340], [450, 364], [500, 392], [549, 424]], 5));
const bottom = line([[106, 426], [109, 434], [114, 447], [123, 462], [133, 471], [139, 457], [146, 448], [168, 443], [208, 447], [256, 464], [300, 484], [352, 514], [430, 554], [549, 576]]);
const breadth = line(spline([[106, 0], [110, 8], [122, 16], [140, 27], [165, 37], [200, 50], [240, 62], [300, 76], [360, 86], [420, 92], [480, 94], [549, 94]], 4));

/** A spot on the head. `height` is -1 at the top and 1 at the bottom. */
function onHead(x: number, height: number, side: number): Spot {
  const [high, low] = [top(x), bottom(x)];
  const y = mixed(high, low, (height + 1) / 2);
  // The head is larger than life, and grows out of the neck.
  return [545 + (x - 545) * 1.16, 500 + (y - 500) * 1.16, side * breadth(x) * Math.sqrt(Math.max(0, 1 - height * height)) * 1.16];
}

/** The part of a shape inside a cell with straight sides */
function inside(shape: number[][], cell: number[][]) {
  let rest = shape;
  for (let i = 0; i < cell.length && rest.length; i++) {
    const [[ax, ay], [bx, by]] = [cell[i], cell[(i + 1) % cell.length]];
    const depth = ([x, y]: number[]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    rest = rest.flatMap((point, k) => {
      const next = rest[(k + 1) % rest.length];
      const [d, e] = [depth(point), depth(next)];
      const kept = d >= 0 ? [point] : [];
      if (d >= 0 !== e >= 0) kept.push([mixed(point[0], next[0], d / (d - e)), mixed(point[1], next[1], d / (d - e))]);
      return kept;
    });
  }
  return rest;
}

const columns = [106, 108, 113, 118, 125, 133, 139, 146, 157, 170, 185, 200, 216, 232, 248, 266, 286, 308, 334, 364, 396, 430, 468, 508, 549];
const ROWS = 12;
/** The beak's hook, which hides what is behind it */
const HOOK = 6;

type Cell = { column: number; corners: number[][]; /** As seen from the side, and a little larger, so that neighbors overlap */ flat: number[][] };
const cells: Cell[] = columns.slice(1).flatMap((right, column) => {
  const left = columns[column];
  return Array.from({ length: ROWS }, (_, row) => {
    const [high, low] = [row, row + 1].map((k) => -Math.cos((k / ROWS) * Math.PI));
    const corners = [[left, high], [right, high], [right, low], [left, low]];
    return { column, corners, flat: corners.map(([x, height], i) => [x + (i % 3 ? 0.7 : -0.7), mixed(top(x), bottom(x), (height + 1) / 2) + (i < 2 ? -0.7 : 0.7)]) };
  });
});

const { dark, navy, blue, sky, orange, light, clay, cream, lavender, lilac, gold, goldShade } = plumage;

/**
 * The logo's flat shapes, one over the other: the navy crown, the orange hood that runs into the breast, and the
 * white face. The marks with `near` belong to the side toward the viewer. On the other one they would only
 * ever show as slivers at the edge of the face.
 */
const marks: { color: string; shape?: number[][]; near?: true }[] = [
  { color: navy },
  { color: blue, shape: outline([[186, 300, 1], [560, 300, 1], [560, 420, 1], [500, 398], [440, 376], [380, 364], [320, 360], [250, 364], [188, 374, 1]]) },
  { color: sky, near: true, shape: outline([[236, 361, 1], [300, 349], [370, 347], [440, 366, 1], [370, 357], [300, 357]]) },
  { color: cream, near: true, shape: outline([[404, 392, 1], [452, 404], [504, 440], [536, 492, 1], [494, 452], [448, 420]]) },
  { color: orange, shape: outline([[206, 440, 1], [238, 432], [262, 412], [292, 398, 1], [350, 414], [430, 452], [560, 530, 1], [560, 640, 1], [200, 640, 1]]) },
  { color: light, shape: outline([[270, 408, 1], [292, 398, 1], [350, 414], [430, 452], [546, 522, 1], [430, 478], [346, 438]]) },
  { color: clay, shape: outline([[214, 444, 1], [262, 454], [310, 472], [366, 500], [440, 538], [530, 580, 1], [530, 640, 1], [200, 640, 1]]) },
  { color: cream, shape: outline([[90, 480, 1], [90, 350, 1], [176, 350, 1], [182, 372, 1], [200, 388, 1], [250, 386], [306, 402, 1], [276, 406], [256, 424], [234, 440], [208, 452, 1], [140, 480, 1]]) },
  { color: lavender, shape: outline([[90, 424, 1], [126, 428], [146, 430], [178, 424], [214, 425], [242, 433, 1], [208, 456, 1], [140, 490, 1], [90, 490, 1]]) },
  { color: lavender, near: true, shape: outline([[206, 412, 1], [226, 421], [250, 416], [290, 401, 1], [268, 414], [250, 426], [224, 429]]) },
  { color: lilac, near: true, shape: outline([[109, 440, 1], [122, 447], [140, 446], [146, 452, 1], [138, 490, 1], [104, 490, 1]]) },
  { color: dark, near: true, shape: outline([[142, 445, 1], [166, 434], [206, 435], [246, 442, 1], [222, 446], [196, 445], [166, 442]]) },
  { color: dark, near: true, shape: outline([[186, 383, 1], [216, 379], [252, 385], [286, 398, 1], [256, 405], [240, 416], [220, 417], [204, 405]]) },
  { color: gold, near: true, shape: outline([[203, 392, 1], [228, 390], [254, 396, 1], [242, 408], [226, 411], [212, 404]]) },
  { color: goldShade, near: true, shape: outline([[203, 392, 1], [228, 390], [254, 396, 1], [230, 396], [210, 397]]) },
  { color: dark, near: true, shape: outline([[219, 390, 1], [238, 392, 1], [237, 402], [229, 406], [221, 401]]) },
  { color: cream, near: true, shape: outline([[221, 394, 1], [227, 394, 1], [226, 399, 1], [222, 398, 1]]) },
  { color: dark, near: true, shape: outline([[136, 420, 1], [146, 411], [160, 412, 1], [152, 419]]) },
];

/** Each mark cut along the cells, so every bit of it can follow the round head and hide where the head turns away */
const pieces = marks.map(({ color, shape, near }) => ({
  color,
  near,
  bits: cells.flatMap((cell, index) => {
    const points = (shape ? inside(shape, cell.flat) : cell.flat).map(([x, y]) => {
      const [high, low] = [top(Math.max(106, x)), bottom(Math.max(106, x))];
      return [Math.max(106, x), Math.max(-1, Math.min(1, ((y - high) / (low - high)) * 2 - 1))];
    });
    return points.length > 2 ? [{ index, points }] : [];
  }),
}));

/** The crest: feathers that stand up behind the crown, by their two roots and their tip */
const crest = [
  { roots: [[372, 352], [446, 392]], tip: [486, 362], color: navy },
  { roots: [[300, 344], [390, 360]], tip: [410, 314], color: blue },
];

export function drawHead(frame: Frame, time: number, wind: number) {
  for (const { roots, tip, color } of crest) {
    const feathers = [-34, 34, 0].map((out) => {
      const lift = wind * 6 * Math.sin(time * 7 + out);
      const place = ([x, y]: number[], z: number) => frame.see([545 + (x - 545) * 1.16, 500 + (y - 500) * 1.16, z]);
      return [place(roots[0], out - 12), place([tip[0], tip[1] + Math.abs(out) * 0.4 + lift], out * 1.3), place(roots[1], out + 12)];
    });
    frame.fill(feathers, color);
  }
  const shown = [1, -1].map((side) =>
    cells.map(({ corners }) => area(corners.map(([x, height]) => frame.see(onHead(x, height, side)))) * side > 0),
  );
  for (const hook of [false, true]) {
    if (hook) {
      const around = cells.filter(({ column }) => column < HOOK).flatMap(({ corners }) => corners);
      frame.fill([hull([1, -1].flatMap((side) => around.map(([x, height]) => frame.see(onHead(x, height, side)))))], lavender, 0);
    }
    for (const { color, near, bits } of pieces) {
      const visible = (near ? [1] : [1, -1]).flatMap((side, i) =>
        bits
          .filter(({ index }) => cells[index].column < HOOK === hook && shown[i][index])
          .map(({ points }) => points.map(([x, height]) => frame.see(onHead(x, height, side)))),
      );
      frame.fill(visible, color, hook && !near ? 1.2 : 0);
    }
  }
}
