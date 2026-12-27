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

const { dark, navy, blue, sky, orange, light, clay, cream, lavender, lilac, gold } = plumage;

/** The brow of the sketch: nearly flat, from the front of the eye back to a point */
const brow: Corner[] = [[201, 390.4, 1], [214, 388.2], [235, 387], [255, 387.6], [275, 390], [289, 393, 1]];

/**
 * The logo's flat shapes, one over the other: the navy crown, the orange hood that runs into the breast, and the
 * white face, whose eye, brow, cheek and mouth are traced from Coby's sketch. The marks with `near` belong to the side toward the viewer. On the other one they would only
 * ever show as slivers at the edge of the face.
 */
const marks: { color: string; shape?: number[][]; near?: true }[] = [
  { color: navy },
  { color: blue, shape: outline([[186, 300, 1], [560, 300, 1], [560, 420, 1], [500, 398], [440, 376], [380, 364], [320, 360], [250, 364], [188, 374, 1]]) },
  { color: sky, near: true, shape: outline([[236, 361, 1], [300, 349], [370, 347], [440, 366, 1], [370, 357], [300, 357]]) },
  { color: cream, near: true, shape: outline([[404, 392, 1], [452, 404], [504, 440], [536, 492, 1], [494, 452], [448, 420]]) },
  { color: orange, shape: outline([...brow, [350, 414], [430, 452], [560, 530, 1], [560, 640, 1], [200, 640, 1]]) },
  { color: light, shape: outline([[289, 393, 1], [350, 414], [430, 452], [546, 522, 1], [430, 478], [346, 434]]) },
  { color: clay, shape: outline([[229, 449, 1], [266, 456], [310, 472], [366, 500], [440, 538], [530, 580, 1], [530, 640, 1], [200, 640, 1]]) },
  // The face, from the brow down along the cheek to the mouth, and the beak below the mouth
  { color: cream, shape: outline([[90, 480, 1], [90, 350, 1], [176, 350, 1], [180, 374, 1], [192, 380], ...brow, [278, 393.5], [270, 394.6], [265, 398], [261, 405], [257, 412], [250, 419], [240, 424.5], [225, 428], [213, 427, 1], [211, 440, 1], [140, 480, 1]]) },
  { color: lavender, shape: outline([[90, 424, 1], [126, 428], [146, 430], [178, 423], [213.5, 425, 1], [212.4, 434, 1], [235, 440, 1], [226, 458, 1], [206, 470, 1], [140, 490, 1], [90, 490, 1]]) },
  { color: lilac, near: true, shape: outline([[109, 440, 1], [122, 447], [140, 446], [146, 452, 1], [138, 490, 1], [104, 490, 1]]) },
  { color: dark, near: true, shape: outline([[144, 444, 1], [158, 438], [174, 434], [194, 432.4], [213, 432.6], [225, 435], [236, 438.6], [246, 439], [258, 434, 1], [251, 440.6], [240, 442.8], [230, 441], [213, 437.4], [194, 436.4], [174, 438]]) },
  // The eye, hanging from the brow: its dark lid and pupil, and what shows around the pupil
  { color: dark, near: true, shape: outline([[201.7, 390.2, 1], [215.8, 387.5], [230.6, 386.6, 1], [233, 393.4], [232.5, 398], [229.2, 401.8], [219.8, 404.7], [210.3, 404.5], [204.9, 399.9]]) },
  { color: gold, near: true, shape: outline([[205.8, 391.5, 1], [218.4, 389.9, 1], [216.3, 394.2], [216.6, 399.3, 1], [211.7, 397.7], [208.2, 395]]) },
  { color: gold, near: true, shape: outline([[226.6, 391.8, 1], [228.7, 392.9], [229.5, 396.1], [226.8, 399.1, 1]]) },
  { color: cream, near: true, shape: outline([[220.3, 393.7, 1], [223.3, 394.5, 1], [223.8, 399.1, 1]]) },
  { color: dark, near: true, shape: outline([[139.6, 419.4, 1], [142, 416.4], [148, 415.8, 1], [144.6, 418.4], [143.4, 422.6, 1]]) },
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
