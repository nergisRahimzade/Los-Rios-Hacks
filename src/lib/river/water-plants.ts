import { fill, spline, type Canvas, type Point } from "./shapes";

/* The plants on the river bed, traced from Coby's sketch. They keep the sketch's own units, where y = 775 is the bed. */

type Greens = [lit: string, shade: string];

const greens: Greens[] = [["#7fb08c", "#467f80"], ["#4d8a83", "#2f5a75"], ["#649c86", "#37697c"]];
/** The ones further back, which the water turns blue */
const far: Greens = ["#3f7a9c", "#33659a"];
const leafy: Greens = ["#93b77f", "#4f8c7c"];

/** From the foot to the tip, and how wide it is */
const blades: [Point[], number][] = [
  [[[433, 790], [430, 735], [424, 696], [416, 654]], 30],
  [[[430, 790], [452, 710], [458, 645], [446, 572], [448, 551], [464, 549]], 34],
  [[[500, 785], [524, 705], [537, 655], [522, 611]], 34],
  [[[566, 790], [584, 722], [612, 680], [664, 642], [676, 588]], 34],
  [[[655, 785], [652, 720], [645, 668], [630, 630]], 20],
  [[[655, 790], [667, 712], [690, 676], [722, 643]], 28],
  [[[740, 790], [743, 718], [746, 680], [744, 645]], 24],
  [[[776, 790], [782, 717], [789, 672], [794, 630]], 26],
  [[[796, 790], [810, 711], [850, 650], [923, 618]], 36],
  [[[868, 795], [892, 714], [948, 664], [1004, 570], [1016, 519]], 40],
  [[[1036, 790], [1041, 690], [1032, 622], [1002, 558]], 32],
  [[[1008, 790], [1006, 728], [1003, 696], [1000, 669]], 22],
  [[[1062, 795], [1072, 706], [1079, 630], [1063, 551]], 36],
  [[[1152, 795], [1148, 715], [1138, 640], [1104, 558]], 34],
  [[[1150, 730], [1140, 664], [1126, 620], [1140, 588]], 20],
];

/** The branching plants: each has a stem, and then its branches. */
const branching: Point[][][] = [
  [
    [[126, 795], [127, 740], [118, 690], [105, 645], [86, 585]], [[118, 684], [140, 648], [163, 611]],
    [[106, 646], [112, 620], [119, 597]], [[114, 656], [102, 644], [88, 631]], [[108, 668], [98, 664], [84, 658]],
    [[123, 712], [112, 704], [102, 700]],
  ],
  [
    [[229, 790], [234, 730], [232, 665], [225, 612]], [[231, 652], [212, 622], [190, 600]], [[227, 632], [208, 604], [188, 578]],
    [[230, 634], [245, 616], [264, 600]], [[232, 668], [243, 652], [256, 640]], [[233, 718], [250, 712], [266, 709]],
  ],
  [
    [[309, 785], [312, 745], [324, 690], [330, 627]], [[323, 692], [314, 652], [305, 621]], [[325, 688], [334, 672], [345, 660]],
    [[321, 704], [334, 692], [346, 682]],
  ],
];

type Placed = { line: Point[]; width: number; colors: Greens };

export class WaterPlants {
  private readonly behind: Placed[];
  private readonly blades: Placed[];
  private readonly branching: { lines: Placed[]; root: Point }[];

  /** `place` puts a spot of the sketch into the picture, and `size` scales how thick the plants are. */
  constructor(private readonly place: (x: number, y: number) => Point, private readonly size: number) {
    const smoothed = (points: Point[]) => spline(points.map(([x, y]) => place(x, y)), 7) as Point[];
    this.blades = blades.map(([points, width], i) => ({
      line: smoothed(points), width: width * 1.15 * size, colors: greens[i % greens.length],
    }));
    this.behind = blades.map(([points, width], i) => ({
      line: smoothed(points).map(([x, y], j, all) => {
        const t = j / (all.length - 1);
        return [x + (i % 2 ? 26 : -24) * size * (1 - 0.3 * t), y + 40 * size * t];
      }),
      width: width * 0.8 * size,
      colors: far,
    }));
    this.branching = branching.map((plant) => ({
      root: place(...plant[0][0]),
      lines: plant.map((points, i) => ({ line: smoothed(points), width: (i ? 8 : 13) * size, colors: leafy })),
    }));
  }

  draw(c: Canvas, time: number) {
    for (const blade of this.behind) this.drawBlade(c, blade, time - 0.8, 0.7);
    for (const plant of this.branching) this.drawBranching(c, plant, time);
    for (const blade of this.blades) this.drawBlade(c, blade, time, 1);
  }

  /** How far the water pushes a spot aside. The higher it is, the further it goes. */
  private swayed([x, y]: Point, [rootX, rootY]: Point, time: number, strength = 1): Point {
    const up = Math.max(0, rootY - y) / (200 * this.size);
    const push = (Math.sin(time * 0.9 - rootX * 0.006) + 0.35 * Math.sin(time * 1.7 - rootX * 0.011 - up)) * strength;
    return [x + 15 * this.size * push * up ** 1.5, y + 2 * this.size * Math.abs(push) * up];
  }

  /** One blade: half of it in the light, and half in the shade */
  private drawBlade(c: Canvas, { line, width, colors: [lit, shade] }: Placed, time: number, strength: number) {
    const spine = line.map((point) => this.swayed(point, line[0], time, strength));
    const last = spine.length - 1;
    const edge = (side: number) =>
      spine.map(([x, y], i): Point => {
        const [ax, ay] = spine[Math.max(0, i - 1)];
        const [bx, by] = spine[Math.min(last, i + 1)];
        const length = Math.hypot(bx - ax, by - ay) || 1;
        const t = i / last;
        const half =
          (width / 2) * (0.55 + 0.75 * Math.sin(Math.PI * Math.min(1, t * 1.25 + 0.12))) * Math.min(1, (1 - t) / 0.55) ** 0.75;
        return [x + ((by - ay) / length) * half * side, y - ((bx - ax) / length) * half * side];
      });
    const back = [...spine].reverse();
    fill(c, [...edge(1), ...back], shade);
    fill(c, [...edge(-1), ...back], lit);
  }

  /** Stems with small round leaves */
  private drawBranching(c: Canvas, { lines, root }: { lines: Placed[]; root: Point }, time: number) {
    const { size } = this;
    for (const { line, width, colors: [, shade] } of lines) {
      const stem = line.map((point) => this.swayed(point, root, time));
      c.beginPath();
      stem.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.lineWidth = width;
      c.lineCap = c.lineJoin = "round";
      c.strokeStyle = shade;
      c.stroke();
    }
    for (const { line } of lines) {
      const stem = line.map((point) => this.swayed(point, root, time));
      const last = stem.length - 1;
      // The leaves start above the bed, and come in pairs, with one more at the tip.
      const leaf = (i: number, turn: number) => {
        const [ax, ay] = stem[Math.max(0, i - 1)];
        const [bx, by] = stem[Math.min(last, i + 1)];
        this.drawLeaf(c, stem[i], Math.atan2(by - ay, bx - ax) + turn, 21 * size);
      };
      for (let i = line === lines[0].line ? 10 : 4; i < last - 1; i += 5) for (const side of [-1, 1]) leaf(i, side * 0.95);
      leaf(last, 0);
    }
  }

  private drawLeaf(c: Canvas, [x, y]: Point, angle: number, length: number) {
    const [lit, shade] = leafy;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const spot = (along: number, aside: number): Point => [
      x + (cos * along - sin * aside) * length, y + (sin * along + cos * aside) * length,
    ];
    const side = (s: number) => spline([spot(0, 0), spot(0.34, 0.26 * s), spot(0.72, 0.25 * s), spot(1.1, 0)], 5) as Point[];
    // The upper side catches the light.
    const up = cos >= 0 ? -1 : 1;
    fill(c, side(up), lit);
    fill(c, side(-up), shade);
  }
}
