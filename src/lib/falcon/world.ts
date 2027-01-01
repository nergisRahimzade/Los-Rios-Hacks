import { water } from "@/lib/river/colors";
import type { River } from "@/lib/river/river";
import { fill, fillEllipse, inside, spline, type Canvas, type Point } from "@/lib/river/shapes";
import { drawValleyRiver } from "@/lib/river/valley-river";
import { Dice, mixed, sliver } from "./ink";
import { drawBoulder, drawBushes, drawCrown, drawTrunk, drawTuft } from "./plants";
import { rock, slivers, smear, trunk, type Tones } from "./smears";
import { rushAt } from "./story";

/** The scene is drawn on a grid of 1920 by 1080. Windows of another shape show more around it. */
export const SCENE = { width: 1920, height: 1080 };

/** The edges of what the window shows, in units of the scene */
export type Frame = { left: number; right: number; top: number; bottom: number };

const wood: Tones = ["#a87d70", "#7a5966"];
const paleWood: Tones = ["#bf9a88", "#a4817f"];
const leaves: Record<"light" | "mid" | "dark", Tones> = {
  light: ["#7fb08c", "#4f8a82", "#93bd92"],
  mid: ["#649c86", "#3d7280", "#7bae8c"],
  dark: ["#4d8a83", "#2f5a75", "#649c86"],
};
const stone: Tones[] = [["#b6b1c6", "#7f7b9f"], ["#c6c1d1", "#8d89a9"]];
const sand = { lit: "#d6bcae", shade: "#a88f9f" };
const ground = { far: "#5f938c", near: "#4d8a83" };
const skyPink = "#e3b9b8";

const wrap = (value: number, period: number) => ((value % period) + period) % period;
/** An uneven edge: a wave across the mass, `size` high */
const ripple = (size: number, waves: number, phase = 0) => (t: number) => size * Math.sin(t * waves + phase);
/** The same, over the round top of a tree */
const crown = (rise: number, waves: number) => (t: number) => -rise * Math.sin(Math.PI * t) - 6 * Math.sin(t * waves);

function newCanvas(width: number, height: number, resolution: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * resolution);
  canvas.height = Math.round(height * resolution);
  const c = canvas.getContext("2d")!;
  c.scale(resolution, resolution);
  return { canvas, c };
}

/** The same picture twice: as it is, and as it looks when it rushes past */
type Picture = { clear: HTMLCanvasElement; smeared: HTMLCanvasElement };

function picture(width: number, height: number, resolution: number, draw: (c: Canvas, smeared: boolean) => void): Picture {
  const [clear, smeared] = [false, true].map((fast) => {
    const { canvas, c } = newCanvas(width, height, resolution);
    draw(c, fast);
    return canvas;
  });
  return { clear, smeared };
}

/** Draws a picture as smeared as the speed makes it, 0 to 1. The smears lie over the clear picture as they come and go. */
function drawPicture(c: Canvas, { clear, smeared }: Picture, blur: number, x: number, y: number, width: number, height: number) {
  if (blur < 1) c.drawImage(clear, x, y, width, height);
  if (blur <= 0) return;
  c.globalAlpha = blur;
  c.drawImage(smeared, x, y, width, height);
  c.globalAlpha = 1;
}

/** A strip of scenery that repeats as it goes by. Far strips go by slower, at a part (`pace`) of the world's speed. */
type Strip = { picture: Picture; pace: number; width: number; top: number; height: number };

type DrawStrip = (c: Canvas, smeared: boolean) => void;

function strip(pace: number, width: number, top: number, bottom: number, resolution: number, draw: DrawStrip): Strip {
  const drawCopies: DrawStrip = (c, smeared) => {
    for (const copy of [-1, 0, 1]) {
      c.save();
      c.translate(copy * width, -top);
      draw(c, smeared);
      c.restore();
    }
  };
  return { picture: picture(width, bottom - top, resolution, drawCopies), pace, width, top, height: bottom - top };
}

type Edge = (t: number) => number;
/** Where a mass of leaves is, and how its edges run when it's smeared */
type Mass = { x: [number, number]; y: [number, number]; tones: Tones; tooth?: number; top?: Edge; bottom?: Edge; round?: number };

/** From back to front: pale far trees, two rows of undergrowth, and the trees along the river */
function scenery(resolution: number): Strip[] {
  const pale: Tones = ["#d8c3a4", "#cbbd9f", "#e3cda9"];
  const farCrowns: Mass[] = [
    { x: [-60, 330], y: [300, 560], tones: pale, tooth: 26 },
    { x: [640, 930], y: [250, 430], tones: pale, tooth: 24 },
    { x: [960, 1110], y: [270, 400], tones: pale },
    { x: [1220, 1560], y: [260, 470], tones: pale, tooth: 24 },
    { x: [1780, 2000], y: [300, 560], tones: pale, tooth: 26 },
  ];
  const mid: Tones = ["#b3bc9c", "#9db49a", "#c3c6a2"];
  const farBushes: Mass[] = [
    { x: [-80, 680], y: [610, 800], tones: mid, tooth: 20, top: ripple(18, 9) },
    { x: [560, 1000], y: [660, 800], tones: mid, tooth: 18, top: ripple(12, 8) },
    { x: [1180, 2000], y: [630, 800], tones: mid, tooth: 20, top: ripple(16, 11, 1) },
  ];
  const near: Tones = ["#86aa95", "#6b9a8f", "#9bb899"];
  const nearBushes: Mass[] = [
    { x: [-80, 640], y: [706, 880], tones: near, tooth: 16, top: ripple(10, 14) },
    { x: [800, 1300], y: [724, 810], tones: near, tooth: 15, top: ripple(8, 12) },
    { x: [1420, 2000], y: [700, 810], tones: near, tooth: 16, top: ripple(10, 10) },
  ];
  const bushes = (seed: number, masses: Mass[]): DrawStrip => (c, smeared) => {
    const dice = new Dice(seed);
    for (const { x, y, tones, ...edges } of masses) {
      if (smeared) smear(c, dice, x, y, tones, edges);
      else drawBushes(c, dice, x, y, tones);
    }
  };

  return [
    strip(0.2, 2300, 220, 780, resolution * 0.8, (c, smeared) => {
      const dice = new Dice(4);
      for (const x of [250, 700, 1010, 1500, 1800]) {
        const points: Point[] = [[x, 330], [x + 6, 480], [x + 34, 740]];
        if (smeared) trunk(c, dice, points, [18, 24], paleWood, [10, 70], 3);
        else drawTrunk(c, dice, points, [18, 24], paleWood);
      }
      for (const { x, y, tones, tooth } of farCrowns) {
        if (smeared) smear(c, dice, x, y, tones, { tooth });
        else drawCrown(c, dice, x, y, tones);
      }
    }),
    strip(0.36, 2240, 560, 840, resolution * 0.8, bushes(9, farBushes)),
    strip(0.6, 2240, 670, 900, resolution, bushes(12, nearBushes)),
    strip(1, 2460, 40, 830, resolution, drawTrees),
  ];
}

function drawTrees(c: Canvas, smeared: boolean) {
  const bark = new Dice(21);
  const trunks: [points: Point[], widths: [number, number]][] = [
    [[[64, 318], [66, 403], [88, 525], [144, 696], [183, 777]], [40, 58]],
    [[[716, 318], [728, 435], [765, 525], [833, 640], [892, 777]], [38, 52]],
    [[[1112, 195], [1121, 281], [1129, 428], [1151, 567], [1200, 772]], [36, 48]],
    [[[1361, 318], [1363, 403], [1375, 501], [1400, 611], [1444, 772]], [40, 54]],
    [[[1566, 318], [1573, 440], [1593, 557], [1639, 650], [1727, 767]], [48, 72]],
    [[[1986, 300], [1990, 430], [2008, 560], [2046, 680], [2098, 777]], [42, 60]],
  ];
  for (const [points, widths] of trunks) {
    if (smeared) trunk(c, bark, points, widths, wood, [14, 120], 5);
    else drawTrunk(c, bark, points, widths, wood);
  }

  const crowns: Mass[] = [
    { x: [34, 110], y: [195, 352], tones: leaves.mid, top: ripple(-10, 5) },
    { x: [584, 711], y: [178, 362], tones: leaves.light, tooth: 23, top: ripple(8, 7), bottom: ripple(6, 9) },
    { x: [1207, 1414], y: [195, 332], tones: leaves.light, top: ripple(10, 8) },
    { x: [877, 1126], y: [93, 227], tones: leaves.mid, tooth: 21, top: crown(34, 9), bottom: (t) => -10 * t },
    { x: [1439, 1678], y: [147, 337], tones: leaves.mid, tooth: 23, top: crown(38, 8), bottom: (t) => -10 * t },
    { x: [1830, 2147], y: [127, 366], tones: leaves.dark, tooth: 24, round: 0.22 },
  ];
  const dice = new Dice(33);
  for (const { x, y, tones, ...edges } of crowns) {
    // A smear is as wide as its longest teeth, so the leaves it comes from are wider than its middle.
    if (smeared) smear(c, dice, x, y, tones, { ...edges, under: true });
    else drawCrown(c, dice, [x[0] - 50, x[1] + 60], [y[0] - 34, y[1] + 14], tones);
  }
}

/** The low sun. The speed drags it flat. */
function drawSky(c: Canvas, smeared: boolean) {
  const dice = new Dice(4);
  c.translate(900, -200);
  if (!smeared) {
    // Soft, uneven clouds along the top of the light
    fill(c, spline([[-960, 330], [-520, 262], [-80, 318], [420, 250], [900, 300], [1380, 244], [1860, 306], [2400, 256], [2880, 320]], 12).concat([[2880, 900], [-960, 900]]) as Point[], "#f0c9b0");
    for (const [radius, color] of [[400, "#f7d9b4"], [280, "#fbe4c0"], [170, "#fff1cf"]] as const) {
      fillEllipse(c, 1130, 560, radius, radius * 0.92, color);
    }
    return;
  }
  fill(c, [[-900, 250], [2820, 250], [2820, 800], [-900, 800]], "#f0c9b0");
  const rows = 9;
  const sun = (halfWidth: number, halfHeight: number, color: string) => {
    const reach = (i: number) => {
      const t = (i / rows) * 2 - 1;
      return { y: 560 + halfHeight * t, across: halfWidth * Math.sqrt(1 - t * t * 0.98) };
    };
    const outline: Point[] = [];
    for (let i = 0; i <= rows; i++) {
      const { y, across } = reach(i);
      outline.push([1130 + across + dice.roll(20, 90), y], [1130 + across - 30, y + (halfHeight * 0.9) / rows]);
    }
    for (let i = rows; i >= 0; i--) {
      const { y, across } = reach(i);
      outline.push([1130 - across + 30, y + (halfHeight * 0.5) / rows], [1130 - across - dice.roll(20, 90), y]);
    }
    fill(c, outline, color);
  };
  sun(900, 236, "#f7d9b4");
  sun(620, 166, "#fbe4c0");
  sun(380, 100, "#fff1cf");
  slivers(c, dice, 9, [100, 1900], [300, 700], [400, 900], [4, 10], ["#f7d9b4", "#eec0b0", "#fbe4c0"]);
}

/** A bank of the river, as a height for every x. Past both ends it runs on almost level. */
function bankLine(points: Point[]) {
  const line = spline(points, 8);
  const [first, last] = [line[0], line[line.length - 1]];
  return (x: number) => {
    if (x <= first[0]) return first[1] + 70 * (1 - Math.exp((x - first[0]) / 260));
    if (x >= last[0]) return last[1] - 60 * (1 - Math.exp((last[0] - x) / 260));
    const i = Math.max(1, line.findIndex(([end]) => end >= x));
    const [a, b] = [line[i - 1], line[i]];
    return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1);
  };
}

const farBank = bankLine([
  [-15, 850], [0, 846], [71, 800], [144, 790], [266, 787], [413, 790], [706, 790], [1072, 784], [1439, 776], [1732, 766], [1830, 756], [1928, 742],
]);
const nearBank = bankLine([
  [-15, 1068], [34, 1040], [120, 1008], [217, 984], [364, 970], [486, 967], [682, 981], [804, 1000], [950, 1012], [1195, 1014],
  [1341, 1002], [1488, 984], [1634, 960], [1781, 934], [1928, 908],
]);

/** A rock's picture, where it stands on a bank that repeats, and how deep it sits */
type Rock = { x: number; drop: number; picture: Picture; width: number; height: number };

function rocks(resolution: number, seed: number, sizes: [x: number, width: number, height: number][], drop: (i: number) => number) {
  return sizes.map(([x, width, height], i): Rock => {
    const [fullWidth, fullHeight] = [width * 4.4, height * 1.2];
    const both = picture(fullWidth, fullHeight, resolution, (c, smeared) => {
      const draw = smeared ? rock : drawBoulder;
      draw(c, new Dice(seed + i), width * 1.2, height * 1.08, width, height, stone[i % 2]);
    });
    return { x: x - width * 1.2, drop: drop(i) - height * 1.08, picture: both, width: fullWidth, height: fullHeight };
  });
}

const farRocks: [number, number, number][] = [
  [134, 78, 60], [203, 88, 46], [271, 75, 42], [354, 83, 50], [706, 68, 40], [999, 80, 44], [1341, 73, 48], [1752, 63, 60], [1820, 75, 64], [1952, 88, 44],
];
const nearRocks: [number, number, number][] = [
  [30, 86, 46], [128, 96, 44], [232, 104, 48], [352, 92, 40], [470, 112, 46], [600, 96, 40], [716, 120, 44], [850, 132, 50],
  [1000, 104, 54], [1112, 126, 58], [1262, 136, 62], [1400, 112, 56], [1520, 132, 64], [1660, 120, 62], [1770, 136, 76], [1880, 130, 70],
];

const list = <T>(seed: number, count: number, make: (dice: Dice, i: number) => T) => {
  const dice = new Dice(seed);
  return Array.from({ length: count }, (_, i) => make(dice, i));
};

/** Streaks in the river under the falcon, by their height in it from the far bank (0) to the near one (1) */
const streaks = list(52, 26, (dice, i) => ({
  height: 0.17 + (0.76 * ((i % 13) + dice.roll(0.1, 0.9))) / 13,
  x: dice.roll(0, 3600),
  length: dice.roll(380, 980),
  thickness: dice.roll(0.014, 0.042),
  color: [water.mid, water.pale, water.mid, water.deep][i % 4],
}));
const deepWater = [
  { x: -300, length: 1900, from: 0.3, to: 0.66 },
  { x: 1500, length: 1900, from: 0.36, to: 0.76 },
  { x: 3200, length: 1500, from: 0.32, to: 0.64 },
];
const grass = list(61, 70, (dice, i) => ({
  x: dice.roll(0, 2600),
  depth: 40 + i * 7 + dice.roll(0, 8),
  length: dice.roll(140, 420),
  half: dice.roll(3, 7),
  color: ["#649c86", "#3d7280", "#649c86"][i % 3],
}));
/** Tufts of grass on the near ground, and how far below the river they grow */
const tufts = list(83, 15, (dice, i) => ({
  x: i * 173 + dice.roll(0, 120),
  depth: 62 + ((i * 37) % 100),
  height: dice.roll(22, 34),
  tones: [leaves.light, leaves.mid][i % 2],
}));
const air = list(77, 22, (dice, i) => ({
  x: dice.roll(0, 3400),
  y: dice.roll(250, 880),
  length: dice.roll(0.5, 1),
  half: dice.roll(2.6, 5),
  speed: dice.roll(1.5, 2.3),
  color: i % 3 ? "#fff6e6" : "#dcf0f6",
}));

/** The river valley that the falcon races through. Its scenery is drawn once, and then slides past. */
export class World {
  private readonly sky: Picture;
  private readonly strips: Strip[];
  private readonly rocks: { far: Rock[]; near: Rock[] };
  private readonly tufts: { x: number; depth: number; height: number; picture: HTMLCanvasElement }[];

  /** `resolution` is how many pixels a unit of the scene gets. */
  constructor(resolution: number) {
    this.sky = picture(3720, 600, 0.5, drawSky);
    this.strips = scenery(resolution);
    this.rocks = {
      far: rocks(resolution, 70, farRocks, () => 4),
      near: rocks(resolution, 90, nearRocks, (i) => 34 + (i % 3) * 7),
    };
    this.tufts = tufts.map(({ x, depth, height, tones }, i) => {
      const { canvas, c } = newCanvas(height * 2, height * 1.2, resolution);
      drawTuft(c, new Dice(110 + i), height, height * 1.1, height, tones);
      return { x, depth, height, picture: canvas };
    });
  }

  /** `shadow` is where the falcon's shadow lies on the water, counted from its place when the falcon is caught. */
  draw(c: Canvas, frame: Frame, story: number, travelled: number, shadow: number | null) {
    const { left, right, top, bottom } = frame;
    const rush = rushAt(story);
    fill(c, [[left, top], [right, top], [right, bottom], [left, bottom]], skyPink);
    // On very wide windows the sky stretches along.
    const skyLeft = Math.min(-900, left);
    drawPicture(c, this.sky, rush, skyLeft, 200, Math.max(2820, right) - skyLeft, 600);
    for (const strip of this.strips) this.slide(c, frame, strip, travelled, rush);
    this.drawRiver(c, frame, travelled, rush, shadow);
  }

  private slide(c: Canvas, { left, right }: Frame, { picture, pace, width, top, height }: Strip, travelled: number, rush: number) {
    const stretch = 1 + (pace < 0.5 ? 0.9 : 1.5) * rush;
    const middle = SCENE.width / 2;
    const gone = middle + travelled * pace;
    const [from, to] = [left, right].map((x) => (x - middle) / stretch + gone);
    for (let copy = Math.floor(from / width); copy * width < to; copy++) {
      drawPicture(c, picture, rush, middle + (copy * width - gone) * stretch, top, width * stretch + 0.6, height);
    }
  }

  private drawRiver(c: Canvas, { left, right, bottom }: Frame, travelled: number, rush: number, shadow: number | null) {
    const stretch = 1 + 1.5 * rush;
    const wavy = (bank: (x: number) => number, size: number, pace: number, phase: number) => (x: number) => {
      const at = x + travelled * pace;
      return bank(x) + size * (0.65 * Math.sin(at / 330 + phase) + 0.35 * Math.sin(at / 150 + phase * 2));
    };
    const far = wavy(farBank, 8, 1, 0);
    const near = wavy(nearBank, 9, 1.35, 2);
    const across: number[] = [];
    for (let x = left - 20; x <= right + 40; x += 30) across.push(x);
    const line = (bank: (x: number) => number, drop: number) => across.map((x): Point => [x, bank(x) + drop]);
    const everythingBelow = (bank: (x: number) => number, drop: number, color: string) =>
      fill(c, [...line(bank, drop), [right + 40, bottom + 20], [left - 20, bottom + 20]], color);
    const drawRocks = (all: Rock[], period: number, pace: number, bank: (x: number) => number) => {
      for (const { x, drop, picture, width, height } of all) {
        const first = wrap(x - travelled * pace + 500, period) - 500;
        for (let place = first - period; place < right; place += period) {
          if (place + width * stretch > left) drawPicture(c, picture, rush, place, bank(place) + drop, width * stretch, height);
        }
      }
    };

    everythingBelow(far, -28, ground.far);
    drawRocks(this.rocks.far, 2300, 1, far);
    everythingBelow(far, -4, sand.lit);

    const surface = [...line(far, 8), ...line(near, 0).reverse()];
    fill(c, surface, water.mid);
    inside(c, surface, () => {
      const at = (height: number, x: number) => mixed(far(x), near(x), height);
      const band = (x: number, length: number, from: number, to: number, color: string, taper: number) => {
        if (x + length < left || x > right) return;
        const steps = Math.max(8, Math.min(40, Math.round(length / 60)));
        const [upper, lower]: Point[][] = [[], []];
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const half = ((to - from) / 2) * Math.sin(Math.PI * t) ** taper;
          upper.push([x + length * t, at((from + to) / 2 - half, x + length * t)]);
          lower.push([x + length * t, at((from + to) / 2 + half, x + length * t)]);
        }
        fill(c, [...upper, ...lower.reverse()], color);
      };
      band(left - 400, right - left + 800, -0.04, 0.14, water.pale, 0.04);
      /** Repeats a band for as far as the window reaches. */
      const repeat = (x: number, period: number, start: number, length: number, from: number, to: number, color: string, taper: number) => {
        const first = wrap(x - start, period) + start;
        for (let place = first - period; place < right; place += period) band(place, length, from, to, color, taper);
      };
      for (const { x, length, from, to } of deepWater) repeat(x - travelled * 0.8, 4700, -1900, length, from, to, water.deep, 0.5);
      for (const { height, x, length, thickness, color } of streaks) {
        repeat(x - travelled * (0.95 + 0.6 * height), 3600, -1700, length * stretch, height, height + thickness, color, 0.9);
      }
      if (shadow !== null) {
        c.globalAlpha = 0.5;
        band(560 + shadow, 1080, 0.44, 0.56, "#2a4a8c", 0.9);
        c.globalAlpha = 1;
      }
    });

    everythingBelow(near, -4, sand.lit);
    everythingBelow(near, 12, sand.shade);
    everythingBelow(near, 20, ground.near);
    for (const { x, depth, length, half, color } of grass) {
      const first = wrap(x - travelled * 1.35 + 600, 2600) - 600;
      for (let place = first - 2600; place < right; place += 2600) {
        // Slow enough to see, these are only small marks in the grass.
        const long = length * mixed(0.3, 2.5, rush);
        if (place + long > left) sliver(c, place, near(place + long / 2) + depth, long, half * mixed(0.7, 1, rush), color);
      }
    }
    drawRocks(this.rocks.near, 2050, 1.35, near);
    if (rush < 1) {
      c.globalAlpha = 1 - rush;
      for (const { x, depth, height, picture } of this.tufts) {
        const first = wrap(x - travelled * 1.35 + 600, 2600) - 600;
        for (let place = first - 2600; place < right + 50; place += 2600) {
          if (place > left - 50) c.drawImage(picture, place - height, near(place) + depth - height * 1.1, height * 2, height * 1.2);
        }
      }
      c.globalAlpha = 1;
    }
  }

  /** Lines in the wind. A few of them pass in front of the falcon. */
  drawAir(c: Canvas, { left, right }: Frame, story: number, travelled: number, inFront: boolean) {
    const rush = rushAt(story);
    air.forEach(({ x, y, length, half, speed, color }, i) => {
      if ((i % 4 === 0 && (y < 560 || y > 780)) !== inFront) return;
      if (i > 3 && rush < 0.02 + (i / air.length) * 0.55) return;
      const long = mixed(150, 1150, rush) * length;
      const place = wrap(x - travelled * speed - left + 1300, right - left + 2600) + left - 1300;
      sliver(c, place, y, long, half * mixed(0.6, 1.25, rush), color, 0.25);
    });
  }
}

/** The lower half of the river that comes down from About, with the grass that hangs under its bank */
export function drawUpperRiver(c: Canvas, river: River, time: number, behind: number) {
  const hanging = (depth: number) => river.outline(() => 0, ({ along }) => depth + 5 * Math.sin(along * 3.1) + 3 * Math.sin(along * 7.3));
  fill(c, hanging(58), "#4f8c7c");
  fill(c, hanging(46), "#93b77f");
  drawValleyRiver(c, river, time, behind);
}
