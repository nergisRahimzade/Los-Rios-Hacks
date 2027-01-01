import { fill, inside, spline, type Canvas, type Point } from "@/lib/river/shapes";
import { Dice, sliver } from "./ink";

/** A color in the light, one in the shade, and sometimes a brighter one */
export type Tones = [lit: string, shade: string, bright?: string];
type Range = [from: number, to: number];

/** Many thin streaks, spread at random */
export function slivers(c: Canvas, dice: Dice, count: number, x: Range, y: Range, length: Range, half: Range, colors: string[]) {
  for (let i = 0; i < count; i++) {
    const long = dice.roll(...length);
    const at = dice.roll(...x) - long / 2;
    const [level, thick] = [dice.roll(...y), dice.roll(...half)];
    const color = colors.length > 1 ? colors[Math.floor(dice.roll(0, colors.length))] : colors[0];
    sliver(c, at, level, long, thick, color, dice.roll(0.3, 0.7));
  }
}

type SmearOptions = {
  /** Height of one tooth at its ends */
  tooth?: number;
  /** How much narrower it is at the top and bottom, as a part of its width */
  round?: number;
  /** How its upper and lower edges run, from left (0) to right (1) */
  top?: (t: number) => number;
  bottom?: (t: number) => number;
  /** Loose streaks under it */
  under?: boolean;
};

/** A mass of leaves dragged sideways: rows of pointed teeth at both ends, longer on the side it's dragged to */
export function smear(c: Canvas, dice: Dice, x: Range, y: Range, [lit, shade, bright = shade]: Tones, options: SmearOptions = {}) {
  const { tooth = 22, round = 0.12, top = () => 0, bottom = () => 0, under } = options;
  const [[left, right], [upper, lower]] = [x, y];
  const [width, height] = [right - left, lower - upper];
  const rows = Math.max(2, Math.round(height / tooth));
  const row = height / rows;
  const inset = (i: number) => width * round * Math.abs((i / rows) * 2 - 1) ** 1.7;
  const edge = (i: number) => left + width * round + (width * (1 - 2 * round) * i) / 10;

  const outline: Point[] = [];
  for (let i = 0; i <= 10; i++) outline.push([edge(i), upper + top(i / 10)]);
  for (let i = 0; i < rows; i++) {
    outline.push([right - inset(i + 0.5) + dice.roll(40, 150), upper + row * (i + dice.roll(0.35, 0.65))]);
    outline.push([right - inset(i + 1) - dice.roll(0, 30), upper + row * (i + 1)]);
  }
  for (let i = 10; i >= 0; i--) outline.push([edge(i), lower + bottom(i / 10)]);
  for (let i = rows - 1; i >= 0; i--) {
    outline.push([left + inset(i + 0.5) - dice.roll(20, 70), upper + row * (i + dice.roll(0.35, 0.65))]);
    outline.push([left + inset(i) + dice.roll(0, 26), upper + row * i]);
  }
  fill(c, outline, lit);

  inside(c, outline, () => {
    const middle = upper + height * 0.6;
    const line: Point[] = [];
    for (let at = left - 160, i = 0; at < right + 240; i++) {
      const next = dice.roll(50, 190);
      line.push([at, middle + (i % 2 ? 1 : -1) * dice.roll(1, 4)]);
      at += next;
    }
    fill(c, [...line, [right + 300, lower + 90], [left - 300, lower + 90]], shade);
    const part = (from: number, to: number): Range => [height * from, height * to];
    const amount = width / 100;
    const across = (count: number, from: number, to: number, length: Range, half: Range, color: string) =>
      slivers(c, dice, Math.round(count), x, [from, to], length, half, [color]);
    across(amount * 2.2 + 3, middle - height * 0.1, middle + height * 0.02, [120, 300], part(0.03, 0.07), shade);
    across(amount * 1.6 + 2, middle, middle + height * 0.14, [120, 300], part(0.03, 0.06), lit);
    across(amount + 1, middle + height * 0.16, lower, [120, 300], [2.5, 5], lit);
    across(amount + 2, upper + 8, middle - height * 0.14, [140, 320], part(0.02, 0.05), bright);
  });
  if (under) slivers(c, dice, Math.round(width / 36), [left + 30, right - 10], [lower - 10, lower + 12], [90, 230], [4, 9], [shade]);
  slivers(c, dice, 5, [right + 50, right + 190], [upper + 12, lower - 10], [80, 190], [2, 5], [lit]);
  slivers(c, dice, 3, [left - 120, left - 30], [upper + 12, lower - 10], [60, 130], [2, 4], [shade]);
}

/** A tree trunk with its bark dragged sideways, from the top down */
export function trunk(c: Canvas, dice: Dice, points: Point[], [topWidth, bottomWidth]: Range, [lit, shade]: Tones, drag: Range, streaks: number) {
  const line = spline(points, 12) as Point[];
  const half = (i: number) => (topWidth + ((bottomWidth - topWidth) * i) / line.length) / 2;
  const front = line.map(([x, y], i): Point => [x - half(i), y]);
  const back = line.map(([x, y], i): Point => [x + half(i), y]);
  const at = (edge: Point[], y: number) => {
    const i = Math.max(1, edge.findIndex(([, below], k) => k === edge.length - 1 || below >= y));
    const [a, b] = [edge[i - 1], edge[i]];
    return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1] || 1);
  };
  const [upper, lower] = [line[0][1], line[line.length - 1][1]];

  const teeth: Point[] = [];
  for (let y = upper; y < lower; ) {
    const height = dice.roll(9, 26);
    const length = dice.roll() < 0.35 ? dice.roll(drag[0] * 3, drag[1]) : dice.roll(drag[0], drag[0] * 2.4);
    teeth.push([at(back, y), y]);
    teeth.push([at(back, Math.min(lower, y + height * 0.5)) + length, Math.min(lower, y + height * dice.roll(0.4, 0.6))]);
    y += height;
  }
  teeth.push([at(back, lower), lower]);
  fill(c, [...front, ...teeth.reverse()], lit);

  // The shaded half, its edge dragged the same way
  const shadeEdge: Point[] = [];
  for (let y = upper; y < lower; ) {
    const height = dice.roll(12, 30);
    const middle = Math.min(lower, y + height * 0.5);
    shadeEdge.push([at(line, y) - topWidth * 0.12, y], [at(line, middle) + dice.roll(2, topWidth * 0.42), middle]);
    y += height;
  }
  shadeEdge.push([at(line, lower) - topWidth * 0.12, lower]);
  fill(c, [...front, ...shadeEdge.reverse()], shade);

  for (let i = 0; i < streaks; i++) {
    const y = upper + ((lower - upper) * (i + dice.roll(0.2, 0.8))) / streaks;
    sliver(c, at(back, y) + dice.roll(-20, 30), y, dice.roll(150, 330), dice.roll(2, 4.5), lit, 0.2);
    if (i % 2) sliver(c, at(front, y) - dice.roll(60, 130), y, dice.roll(90, 160), dice.roll(1.6, 3), shade, 0.75);
  }
}

/** A rock dragged sideways. `x` is its middle, and `y` the ground. */
export function rock(c: Canvas, dice: Dice, x: number, y: number, width: number, height: number, [lit, shade]: Tones) {
  const drag = width * dice.roll(0.15, 0.35);
  const outline: Point[] = [
    [x - width * 0.5 - drag, y - height * dice.roll(0.16, 0.26)],
    [x - width * 0.47, y - height * 0.4],
    [x - width * 0.52 - drag * 0.5, y - height * 0.5],
    [x - width * 0.4, y - height * 0.66],
    [x - width * 0.42, y - height * 0.76],
    [x - width * 0.22, y - height * 0.92],
    [x + width * 0.04, y - height],
    [x + width * 0.24, y - height * 0.95],
    [x + width * (0.38 + dice.roll(0.2, 0.5)), y - height * 0.86],
    [x + width * 0.42, y - height * 0.72],
    [x + width * (0.5 + dice.roll(0.7, 1.5)), y - height * 0.62],
    [x + width * 0.5, y - height * 0.48],
    [x + width * (0.5 + dice.roll(0.4, 0.9)), y - height * 0.38],
    [x + width * 0.52, y - height * 0.26],
    [x + width * (0.5 + dice.roll(0.9, 1.8)), y - height * 0.14],
    [x + width * 0.44, y],
    [x - width * 0.42, y],
  ];
  fill(c, outline, shade);
  inside(c, outline, () => {
    const top: Point[] = [[-1.2, 1.1], [2, 1.1], [2, 0.56], [0.3, 0.56], [-0.02, 0.44], [0.12, 0.54], [-0.36, 0.5], [-1.2, 0.46]];
    fill(c, top.map(([across, up]): Point => [x + width * across, y - height * up]), lit);
    sliver(c, x - width * 0.3, y - height * 0.24, width * 1.2, height * 0.05, lit, 0.3);
  });
  sliver(c, x + width * 0.3, y - height * dice.roll(0.3, 0.8), width * dice.roll(1.4, 2.2), dice.roll(2, 3.6), lit, 0.25);
}
