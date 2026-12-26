import { clamp01, fill, spline, type Canvas, type Point } from "@/lib/river/shapes";
import { blend } from "@/lib/falcon/ink";

/** The middle of a river, from its spring to its end: x, y, width. */
type Course = [x: number, y: number, width: number][];
type Tree = { x: number; y: number; size: number; pine: boolean; shape: Point[]; tint: number };

/** The valley as the hawk sees it from up high, in the same units as the hero. */
export type Plan = {
  width: number;
  height: number;
  /** How high the horizon stands */
  horizon: number;
  upper: Course;
  lower: Course;
  /** How many points of each course the hero already shows */
  shown: { upper: number; lower: number };
  sun: [x: number, y: number, radius: number];
  sky: { color: string; edge: Point[] }[];
  hills: { color: string; edge: Point[] }[];
  peaks: [x: number, height: number][];
  /** How large a tree is at the bottom of the picture */
  tree: number;
  clouds: { x: number; y: number; size: number; speed: number }[];
};

export const widePlan: Plan = {
  width: 1920,
  height: 1080,
  horizon: 430,
  upper: [[282, 432, 4], [312, 452, 9], [420, 474, 14], [700, 484, 18], [1100, 476, 22], [1500, 486, 26], [1980, 520, 32], [2300, 560, 36]],
  // River 2 leaves on the right, turns out of sight, and comes back along the bottom.
  lower: [
    [246, 432, 5], [206, 462, 14], [222, 506, 25], [380, 554, 36], [760, 578, 46], [1200, 572, 54], [1660, 604, 64], [2080, 664, 78],
    [2200, 748, 94], [1960, 812, 108], [1580, 846, 122], [1220, 888, 140], [930, 966, 164], [760, 1090, 196], [690, 1260, 220], [650, 1520, 240],
  ],
  shown: { upper: 7, lower: 7 },
  sun: [300, 306, 66],
  sky: [
    { color: "#bda6c9", edge: [[-60, 128], [340, 104], [820, 140], [1300, 112], [1980, 138]] },
    { color: "#dcafbd", edge: [[-60, 246], [420, 222], [900, 258], [1420, 226], [1980, 250]] },
    { color: "#f0c3ae", edge: [[-60, 338], [460, 320], [1000, 350], [1500, 326], [1980, 344]] },
  ],
  hills: [
    { color: "#d6c7a2", edge: [[-60, 436], [300, 428], [760, 440], [1240, 428], [1980, 436]] },
    { color: "#9fb097", edge: [[-60, 532], [260, 520], [640, 532], [1100, 516], [1560, 540], [1980, 526]] },
    { color: "#85a192", edge: [[-60, 640], [320, 672], [820, 640], [1320, 664], [1980, 628]] },
    { color: "#628d8c", edge: [[-60, 790], [380, 766], [860, 806], [1360, 760], [1980, 728]] },
    { color: "#557e8c", edge: [[-60, 930], [260, 906], [560, 960], [760, 1140], [900, 1500]] },
    { color: "#48708a", edge: [[700, 1500], [980, 1140], [1280, 1000], [1600, 958], [1980, 904]] },
  ],
  peaks: [[20, 120], [560, 104], [128, 190], [430, 168], [268, 150]],
  tree: 150,
  clouds: [
    { x: 1500, y: 170, size: 190, speed: 13 },
    { x: 620, y: 92, size: 130, speed: 9 },
    { x: 1130, y: 330, size: 105, speed: 7 },
    { x: 60, y: 610, size: 150, speed: 16 },
    { x: 1760, y: 540, size: 130, speed: 12 },
  ],
};

export const tallPlan: Plan = {
  width: 1000,
  height: 1700,
  horizon: 560,
  upper: [[168, 562, 4], [192, 588, 9], [290, 612, 14], [480, 622, 18], [720, 616, 22], [900, 632, 26], [1120, 664, 32], [1300, 700, 36]],
  lower: [
    [140, 562, 5], [108, 604, 15], [122, 664, 27], [230, 724, 38], [450, 752, 47], [690, 752, 55], [930, 792, 66], [1170, 862, 80],
    [1230, 980, 98], [1080, 1090, 116], [840, 1160, 134], [600, 1256, 156], [410, 1420, 186], [310, 1620, 220], [260, 1830, 240], [230, 2140, 260], [220, 2500, 270],
  ],
  shown: { upper: 6, lower: 7 },
  sun: [190, 420, 58],
  sky: [
    { color: "#bda6c9", edge: [[-60, 180], [260, 156], [620, 196], [1060, 170]] },
    { color: "#dcafbd", edge: [[-60, 326], [300, 300], [680, 340], [1060, 316]] },
    { color: "#f0c3ae", edge: [[-60, 450], [320, 430], [700, 464], [1060, 442]] },
  ],
  hills: [
    { color: "#d6c7a2", edge: [[-60, 566], [260, 558], [640, 570], [1060, 562]] },
    { color: "#9fb097", edge: [[-60, 690], [240, 676], [600, 696], [1060, 682]] },
    { color: "#85a192", edge: [[-60, 850], [260, 890], [640, 850], [1060, 880]] },
    { color: "#628d8c", edge: [[-60, 1090], [260, 1060], [560, 1110], [1060, 1000]] },
    { color: "#557e8c", edge: [[-60, 1330], [160, 1310], [340, 1420], [500, 1700], [640, 2500]] },
    { color: "#48708a", edge: [[240, 2500], [420, 1780], [600, 1530], [820, 1420], [1060, 1360]] },
  ],
  peaks: [[-10, 110], [360, 96], [76, 170], [268, 150], [160, 134]],
  tree: 150,
  clouds: [
    { x: 760, y: 210, size: 130, speed: 9 },
    { x: 250, y: 120, size: 96, speed: 7 },
    { x: 640, y: 470, size: 80, speed: 6 },
    { x: 40, y: 860, size: 110, speed: 11 },
  ],
};

const distances = (points: number[][]) => {
  const at = [0];
  for (let i = 1; i < points.length; i++) {
    at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  return at;
};

/**
 * The river's banks in the view from up high, as pairs that match the hero's own. The hero shows only
 * the start of each river, so both lists carry on for `more` pairs, out of sight in the hero.
 */
export function unfold(hero: number[][], course: Course, shown: number, side: 1 | -1, more = 18) {
  const line = spline(course, 24);
  const along = distances(line);
  const split = along[(shown - 1) * 24];
  const inHero = distances(hero.map(([ax, ay, bx, by]) => [(ax + bx) / 2, (ay + by) / 2]));
  const whole = inHero[inHero.length - 1];
  const spots = [
    ...inHero.map((spot) => (spot / whole) * split),
    ...Array.from({ length: more }, (_, i) => split + ((along[along.length - 1] - split) * (i + 1)) / more),
  ];
  const high = spots.map((spot) => {
    let i = along.findIndex((value) => value >= spot - 0.001);
    i = Math.max(1, Math.min(line.length - 2, i));
    const [x, y, width] = line[i];
    const [dx, dy] = [line[i + 1][0] - line[i - 1][0], line[i + 1][1] - line[i - 1][1]];
    const half = (width / 2 / Math.hypot(dx, dy)) * side;
    return [x - dy * half, y + dx * half, x + dy * half, y - dx * half];
  });
  const [last, before] = [hero[hero.length - 1], hero[hero.length - 2]];
  const from = [
    ...hero,
    ...Array.from({ length: more }, (_, i) => last.map((value, k) => value + (value - before[k]) * (i + 1) * 1.2)),
  ];
  return { from, high };
}

/** Repeats the same picture every time. */
function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const crown = (bumps: number, turn: number): Point[] =>
  Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const r = 1 + 0.08 * Math.cos(a * bumps + turn);
    return [Math.cos(a) * r, Math.sin(a) * r * 0.86];
  });

const cloud = spline([[-1, 0.1], [-0.72, -0.16], [-0.4, -0.12], [-0.16, -0.36], [0.24, -0.3], [0.42, -0.08], [0.78, -0.12], [1, 0.1], [0.5, 0.18], [-0.1, 0.15], [-0.6, 0.18], [-1, 0.1]], 8) as Point[];

export class Vista {
  private readonly trees: Tree[] = [];
  private readonly sky: { color: string; points: Point[] }[];
  private readonly hills: { color: string; points: Point[] }[];

  constructor(
    private readonly plan: Plan,
    private readonly stretch: number,
    /** How far down the window reaches, which can be past the picture */
    private readonly bottom: number,
  ) {
    const under = (edge: Point[]): Point[] => {
      const line = (spline(edge, 14) as Point[]).map(([x, y]): Point => [x * stretch, y]);
      return [...line, [line[line.length - 1][0], bottom + 400], [line[0][0], bottom + 400]];
    };
    this.sky = plan.sky.map(({ color, edge }) => ({ color, points: under(edge) }));
    this.hills = plan.hills.map(({ color, edge }) => ({ color, points: under(edge) }));
    this.plant();
  }

  /** Trees stand along the banks of river 2 and in loose groves behind it, smaller the farther away. */
  private plant() {
    const { plan, stretch } = this;
    const next = random(23);
    const rivers = [plan.upper, plan.lower].map((course) => spline(course, 16));
    const depth = (y: number) => clamp01((y - plan.horizon) / (plan.height - plan.horizon));
    const add = (x: number, y: number) => {
      const d = depth(y);
      const size = plan.tree * (0.07 + 0.93 * d ** 1.5) * (0.75 + next() * 0.5);
      if (d < 0.05 || x < -60 || x > plan.width + 60) return;
      // The roots stay out of the water, and a crown hides only a little of the river behind it.
      const dry = rivers.every((line) =>
        line.every(([rx, ry, rw]) => Math.hypot(rx - x, ry - y) > rw / 2 + 10 + size * 0.12 && !(Math.abs(rx - x) < size * 0.35 && ry < y && ry + rw / 2 > y - size * 0.75)),
      );
      if (!dry || this.trees.some((tree) => Math.hypot(tree.x - x, (tree.y - y) * 1.7) < (tree.size + size) * 0.36)) return;
      this.trees.push({ x, y, size, pine: next() < 0.32, shape: crown(5 + Math.floor(next() * 3), next() * 6), tint: next() });
    };
    const lower = rivers[1];
    for (let i = 20; i < lower.length - 1; i += 3) {
      const [x, y, width] = lower[i];
      for (const side of [-1, 1]) {
        if (next() < 0.35) continue;
        const reach = width / 2 + plan.tree * depth(y) * (side > 0 ? 1.05 : 0.3) + 12 + next() * 26;
        add(x + (next() - 0.5) * 60, y + side * reach);
      }
    }
    for (let i = 0; i < 90; i++) {
      const [gx, gy] = [next() * plan.width, plan.horizon + 30 + next() ** 1.3 * (this.bottom + 60 - plan.horizon)];
      const near = plan.tree * (0.1 + depth(gy));
      for (let k = 0; k < 1 + next() * 3; k++) add(gx + (next() - 0.5) * near * 2.4, gy + (next() - 0.5) * near * 0.7);
    }
    this.trees.sort((a, b) => a.y - b.y);
    for (const tree of this.trees) tree.x *= stretch;
  }

  /** The sky, the mountains and the ground. The rivers go on top. */
  drawLand(c: Canvas) {
    const { plan, stretch } = this;
    const width = plan.width * stretch;
    c.fillStyle = "#9ba0cc";
    c.fillRect(-100, -1200, width + 200, 2400);
    for (const { color, points } of this.sky) fill(c, points, color);
    const [sx, sy, radius] = plan.sun;
    const disc = (r: number, color: string) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(sx * stretch, sy, r, 0, Math.PI * 2);
      c.fill();
    };
    disc(radius * 2.5, "rgba(255, 228, 184, 0.28)");
    disc(radius * 1.65, "rgba(255, 228, 184, 0.45)");
    disc(radius, "#ffe9c2");

    // A low range runs along the whole horizon.
    const base = plan.horizon + 14;
    const low: Point[] = [[-60, base]];
    const next = random(5);
    for (let x = -60, up = true; x < plan.width + 90; x += 34 + next() * 46, up = !up) low.push([x * stretch, base - (up ? 46 + next() * 34 : 20 + next() * 16)]);
    fill(c, [...low, [width + 160, base]], "#b9a6c9");
    for (const [x, height] of plan.peaks) {
      const [px, half] = [x * stretch, height * 0.86];
      const top: Point = [px, base - height];
      // The ridge falls a little to the right, with the sunny side to its left.
      const foot: Point = [px + half * 0.16, base];
      fill(c, [top, [px + half, base], [px - half, base]], "#8f82b6");
      fill(c, [top, foot, [px - half, base]], "#c39ab3");
      const at = (side: number, part: number): Point => [px + side * half * part, base - height * (1 - part)];
      fill(c, [top, at(1, 0.36), at(0.62, 0.3), at(0.42, 0.42), at(0.16, 0.3)], "#cfc3e0");
      fill(c, [top, at(0.16, 0.3), at(-0.14, 0.42), at(-0.5, 0.3), at(-1, 0.38)], "#fdeadb");
    }
    for (const { color, points } of this.hills) fill(c, points, color);
  }

  drawTrees(c: Canvas) {
    const { horizon, height } = this.plan;
    for (const { x, y, size, pine, shape, tint } of this.trees) {
      const near = clamp01((y - horizon) / (height - horizon));
      const shade = (warm: string, cool: string) => blend(warm, cool, near ** 0.8);
      const [lit, dim] = pine
        ? [shade("#8fae92", "#4b8088"), shade("#769a8e", "#33597c")]
        : tint < 0.5
          ? [shade("#b9bf8b", "#6f9f8d"), shade("#8fab92", "#3f6e86")]
          : [shade("#a4b88c", "#5c9189"), shade("#84a490", "#37617f")];
      c.fillStyle = "rgba(38, 46, 104, 0.24)";
      c.beginPath();
      c.ellipse(x + size * 0.24, y + size * 0.02, size * 0.42, size * 0.09, 0.08, 0, Math.PI * 2);
      c.fill();
      const trunk = shade("#a98a94", "#4a4470");
      const wide = size * 0.055;
      fill(c, [[x - wide * 0.8, y - size * 0.45], [x + wide * 0.8, y - size * 0.45], [x + wide * 1.4, y + size * 0.03], [x - wide * 1.4, y + size * 0.03]], trunk);
      if (pine) {
        for (const [from, to, half] of [[0.14, 0.58, 0.27], [0.36, 0.8, 0.21], [0.6, 1.04, 0.14]]) {
          const [low, top] = [y - from * size, y - to * size];
          fill(c, [[x, top], [x + half * size, low], [x - half * size, low]], dim);
          fill(c, [[x, top], [x + half * size * 0.1, low], [x - half * size, low]], lit);
        }
      } else {
        const r = size * 0.36;
        fill(c, shape.map(([px, py]): Point => [x + px * r, y - size * 0.62 + py * r]), dim);
        fill(c, shape.map(([px, py]): Point => [x - r * 0.16 + px * r * 0.74, y - size * 0.62 - r * 0.17 + py * r * 0.7]), lit);
      }
    }
  }

  /** Clouds drift to the right, so the hawk always seems to press on to the left. `below` picks the ones over the land. */
  drawClouds(c: Canvas, time: number, rise: number) {
    const { plan, stretch } = this;
    const width = plan.width * stretch;
    for (const { x, y, size, speed } of plan.clouds) {
      const room = width + size * 2.4;
      const cx = ((((x * stretch + time * speed + rise * size * 1.2) % room) + room) % room) - size * 1.2;
      // They come down past the viewer as the view climbs.
      const cy = y - (1 - rise) * (300 + size * 3.4);
      const place = (scale: number, dx: number, dy: number) => cloud.map(([px, py]): Point => [cx + px * scale + dx, cy + py * scale + dy]);
      fill(c, place(size, 0, 0), "#e3c8d6");
      fill(c, place(size * 0.88, -size * 0.04, -size * 0.045), "#fdeadb");
    }
  }
}
