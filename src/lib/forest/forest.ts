import { drawBoulder, drawBushes, drawCrown, drawTrunk, drawTuft } from "@/lib/falcon/plants";
import { Dice, eased, mixed } from "@/lib/falcon/ink";
import { fill, fillEllipse, type Canvas, type Point } from "@/lib/river/shapes";

/**
 * A forest that the view can fly through. Everything in it is flat, like the rest of the site, and stands at a real
 * place: x to the right, y up, z ahead, in meters or so. Shapes are drawn once with 100 units to a meter, kept as
 * paths, and then drawn again every frame at the size and in the light that their distance gives them.
 */
type Step =
  { do: "fill"; path: Path2D; color: string } | { do: "clip"; path: Path2D } | { do: "save" } | { do: "restore" };
type Drawing = { steps: Step[]; half: number };
export type Thing = { x: number; y: number; z: number; drawing: Drawing; flip?: boolean; size?: number };

/** Keeps what is drawn, as paths. It only knows what the plants use. */
function keep(half: number, draw: (c: Canvas) => void): Drawing {
  const steps: Step[] = [];
  let path = new Path2D();
  const c = {
    fillStyle: "#000000",
    beginPath: () => (path = new Path2D()),
    moveTo: (x: number, y: number) => path.moveTo(x, y),
    lineTo: (x: number, y: number) => path.lineTo(x, y),
    closePath: () => path.closePath(),
    ellipse: (...all: Parameters<Path2D["ellipse"]>) => path.ellipse(...all),
    fill: () => steps.push({ do: "fill", path, color: c.fillStyle }),
    clip: () => steps.push({ do: "clip", path }),
    save: () => steps.push({ do: "save" }),
    restore: () => steps.push({ do: "restore" }),
  };
  draw(c as unknown as Canvas);
  return { steps, half };
}

const channels = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
const mixes = new Map<string, string>();
/** The haze and the dusk change colors in small steps, so there are few enough to remember. */
function toned(color: string, haze: number, dusk: number) {
  const key = `${color}${haze}/${dusk}`;
  let mix = mixes.get(key);
  if (!mix) {
    const [from, far, near] = [channels(color), channels("#ecd0ae"), channels("#2f4c74")];
    mix = `rgb(${from.map((v, i) => Math.round(mixed(mixed(v, far[i], haze / 40), near[i], dusk / 40))).join(" ")})`;
    mixes.set(key, mix);
  }
  return mix;
}

const bark = [
  ["#a9808a", "#7a6180"],
  ["#a87d70", "#7a5966"],
] as const;
const leaves = [
  ["#649c86", "#3d7280", "#7bae8c"],
  ["#4d8a83", "#2f5a75", "#649c86"],
  ["#7fb08c", "#4f8a82", "#93bd92"],
] as const;
const stone = [
  ["#cbbdd4", "#8f83b0"],
  ["#bdaecb", "#8176a6"],
] as const;

const trunks = Array.from({ length: 5 }, (_, i) => {
  const dice = new Dice(20 + i);
  const lean = () => dice.roll(-26, 26);
  const points: Point[] = [
    [lean() * 2, -2300],
    [lean(), -1300],
    [lean(), -640],
    [lean() * 0.6, -300],
    [0, 8],
  ];
  const width = [84, 100, 72, 92, 110][i];
  return keep(width * 1.6, (c) => drawTrunk(c, dice, points, [width * 0.8, width], [...bark[i % 2]]));
});
const crowns = Array.from({ length: 4 }, (_, i) =>
  keep(290, (c) =>
    drawCrown(c, new Dice(50 + i), [-240, 240], [-130, 110], [...leaves[i % 3]] as [string, string, string]),
  ),
);
const bushes = Array.from({ length: 3 }, (_, i) =>
  keep(230, (c) =>
    drawBushes(c, new Dice(70 + i), [-170, 170], [-90 - i * 16, 6], [...leaves[(i + 1) % 3]] as [
      string,
      string,
      string,
    ]),
  ),
);
const boulders = Array.from({ length: 3 }, (_, i) =>
  keep(80, (c) => drawBoulder(c, new Dice(90 + i), 0, 4, 120 + i * 16, 74 + i * 8, [...stone[i % 2]])),
);
const tufts = Array.from({ length: 2 }, (_, i) =>
  keep(50, (c) => drawTuft(c, new Dice(95 + i), 0, 4, 44, [leaves[2][0], leaves[0][1]])),
);
const patches = Array.from({ length: 2 }, (_, i) =>
  keep(200, (c) => fillEllipse(c, 0, 0, 170, 1, i ? "#8fb091" : "#a9bd8f")),
);
/** A trunk that has fallen across the way, with leaves hanging off it */
const fallen = keep(1500, (c) => {
  const dice = new Dice(41);
  // One end lies on the ground on the left, and the other is caught high in the trees on the right.
  const line = (from: number, to: number, drop: number): Point[] => [
    [from, -0.27 * from + drop],
    [to, -0.27 * to + drop * 0.8],
  ];
  fill(c, [...line(-1190, 1500, -44), ...line(-1190, 1500, 44).reverse()], bark[0][0]);
  fill(c, [...line(-1190, 1500, 8), ...line(-1190, 1500, 44).reverse()], bark[0][1]);
  for (const [x, size] of [
    [-560, 120],
    [-250, 80],
    [230, 100],
    [520, 140],
    [800, 120],
  ]) {
    drawCrown(c, dice, [x - size, x + size], [-0.27 * x - 30, -0.27 * x + size * 0.7], [...leaves[1]] as [
      string,
      string,
      string,
    ]);
  }
});

export type Way = {
  /** Where the view is, sideways and up, for how far it has come */
  x: (z: number) => number;
  y: (z: number) => number;
  /** How far it leans into turns */
  bank: number;
  things: Thing[];
};

export const END = 32;
const pole = 6.4;
/** The view swings around a line of trees: right of the first, left of the second, and so on. */
const swing = (z: number) => eased(1, 5, z) * (1 - eased(18.5, 25, z));

/** Bushes at the foot of the last tree */
const foot: Thing[] = [
  [-3.1, 0],
  [-1.05, 1],
  [-2.1, 2],
].map(([x, kind], i) => ({ x, y: 0, z: END + 2.8 - i * 0.05, drawing: bushes[kind], size: 0.62 }));
const sorted = (things: Thing[]) => things.sort((a, b) => b.z - a.z);
const tree = (x: number, z: number, kind: number, flip = false): Thing => ({
  x,
  y: 0,
  z,
  drawing: trunks[kind % 5],
  flip,
});

/** What grows beside the way on both sides, no closer than `clear` */
function sides(dice: Dice, clear: (z: number) => number, end = END - 1) {
  const things: Thing[] = [];
  for (let z = 1.5; z < end; z += 1.15) {
    for (const side of [-1, 1]) {
      const x = side * (clear(z) + dice.roll(0, 1) ** 1.5 * 9);
      const at = z + dice.roll(-0.5, 0.5);
      if (dice.roll() < 0.62) things.push(tree(x, at, Math.floor(dice.roll(0, 5)), dice.roll() < 0.5));
      const what = dice.roll();
      const beside = side * (clear(z) + dice.roll(-0.5, 5));
      if (what < 0.42)
        things.push({ x: beside + side * 0.8, y: 0, z: at + 0.3, drawing: bushes[Math.floor(dice.roll(0, 3))] });
      else if (what < 0.6)
        things.push({ x: beside, y: 0, z: at - 0.2, drawing: boulders[Math.floor(dice.roll(0, 3))] });
      else things.push({ x: beside - side * 0.6, y: 0, z: at, drawing: tufts[what < 0.8 ? 0 : 1] });
      if (dice.roll() < 0.4)
        things.push({
          x: x + dice.roll(-1, 1),
          y: dice.roll(4.2, 6.4),
          z: at - 0.1,
          drawing: crowns[Math.floor(dice.roll(0, 4))],
        });
    }
  }
  return things;
}

function weaving(): Way {
  const dice = new Dice(5);
  const things = [...foot, ...sides(dice, (z) => (z > 20 ? 2.7 : 3.6), END + 1)];
  for (let i = 0; i < 3; i++) {
    const z = 5 + i * pole;
    things.push(tree(0.1 * (i % 2 ? 1 : -1), z, i, i % 2 > 0));
    things.push({ x: i % 2 ? 0.75 : -0.75, y: 0, z: z - 0.25, drawing: boulders[i % 3] });
    things.push({ x: i % 2 ? -0.7 : 0.7, y: 0, z: z - 0.1, drawing: tufts[i % 2] });
  }
  things.push({ x: 0, y: 3.05, z: 18.3, drawing: fallen, flip: true });
  // A last thick stand of trees before the clearing
  for (let i = 0; i < 14; i++) things.push(tree((i % 2 ? 1 : -1) * dice.roll(2.7, 6.5), 21.5 + i * 0.72, i, i % 3 > 0));
  for (let z = 2; z < END + 20; z += 2.3)
    things.push({ x: dice.roll(-3, 3), y: 0, z, drawing: patches[Math.round(z) % 2] });
  return {
    x: (z) => 1.75 * swing(z) * Math.sin(((z - 5) / pole + 0.5) * Math.PI),
    // It ducks under the fallen tree, and rises again behind it.
    y: (z) =>
      1.75 +
      0.35 * Math.sin(z * 0.42) * swing(z) -
      0.75 * Math.exp(-(((z - 17.6) / 3) ** 2)) +
      0.7 * Math.exp(-(((z - 23.4) / 3) ** 2)),
    bank: 0.6,
    things: sorted(things),
  };
}

export const way = weaving();

/** The far end of the forest: the sun and pale trees, as in Get involved, in its units and counted from the sun */
const far = (() => {
  const dice = new Dice(3);
  const lumps = (from: number, down: (x: number) => number, width: [number, number], depth: number) => {
    const points: Point[] = [];
    for (let x = from; x < -from;) {
      const wide = dice.roll(...width);
      for (let k = 0; k < 10; k++)
        points.push([x + (wide * k) / 10, down(x) + depth * Math.sin((Math.PI * k) / 10) ** 0.62]);
      x += wide;
    }
    return points;
  };
  return keep(0, (c) => {
    for (const [a, b, color] of [
      [1500, 1260, "#e6bdb6"],
      [1160, 1010, "#f0c9b0"],
      [780, 740, "#f7d9b4"],
      [560, 540, "#fbe4c0"],
      [360, 350, "#fff1cf"],
    ] as const) {
      fillEllipse(c, 0, 0, a, b, color);
    }
    const stems = (step: number, width: number, color: string, shift: number) => {
      for (let x = -3300 + shift; x < 3300; x += step * dice.roll(0.7, 1.3)) {
        const [w, lean] = [width * dice.roll(0.8, 1.2), dice.roll(-20, 20)];
        fill(
          c,
          [
            [x - w / 2 + lean, -1300],
            [x + w / 2 + lean, -1300],
            [x + w * 0.6, -300],
            [x + w * 0.85, 330],
            [x - w * 0.85, 330],
            [x - w * 0.6, -300],
          ],
          color,
        );
      }
    };
    stems(270, 32, "#dcbfa6", 0);
    fill(
      c,
      [...lumps(-3400, (x) => -400 + 90 * Math.cos(x / 520), [100, 180], 60), [3400, -2600], [-3400, -2600]],
      "#cfc0a4",
    );
    stems(420, 44, "#c3a596", 90);
    fill(
      c,
      [...lumps(-3400, (x) => -520 + 110 * Math.cos(x / 460 + 1), [90, 160], 56), [3400, -2600], [-3400, -2600]],
      "#a9b595",
    );
    fill(
      c,
      [...lumps(-3400, (x) => 130 - 50 * Math.cos(x / 420), [90, 160], -46), [3400, 2600], [-3400, 2600]],
      "#b9bf9d",
    );
    fill(
      c,
      [...lumps(-3400, (x) => 190 - 40 * Math.cos(x / 380 + 2), [80, 140], -40), [3400, 2600], [-3400, 2600]],
      "#8fb091",
    );
    fill(
      c,
      [
        [-3400, 236],
        [3400, 236],
        [3400, 2600],
        [-3400, 2600],
      ],
      "#7aa88f",
    );
  });
})();

/** How far the view stops from the panther's tree */
const HOME = 3;
/** The size of a unit of Get involved's picture. In tall windows its tree is drawn at about half its size. */
const homeSize = (width: number, height: number) => (width > height ? width / 1920 : (width / 780) * 0.49);
const homeTree = keep(0, (c) => {
  fill(
    c,
    [
      [-60, -9000],
      [512, -9000],
      [500, -1600],
      [506, -500],
      [540, -190],
      [610, -80],
      [730, 0],
      [300, 14],
      [-60, 14],
    ],
    "#a9808a",
  );
  fill(
    c,
    [
      [-60, -9000],
      [186, -9000],
      [170, -1600],
      [186, -420],
      [230, -110],
      [360, 14],
      [-60, 36],
    ],
    "#7a6180",
  );
  for (const [x, y, long] of [
    [300, -700, 240],
    [390, -1050, 260],
    [430, -420, 200],
    [80, -900, 260],
    [60, -420, 230],
    [330, -1700, 280],
    [96, -1900, 260],
  ]) {
    c.fillStyle = "#000000";
    fill(
      c,
      [
        [x, y - long],
        [x + 6, y - long * 0.5],
        [x, y],
        [x - 6, y - long * 0.45],
      ],
      x > 190 ? "#8f6c7f" : "#8d7090",
    );
  }
});

function replay(c: Canvas, { steps }: Drawing, haze: number, dusk: number) {
  for (const step of steps) {
    if (step.do === "save") c.save();
    else if (step.do === "restore") c.restore();
    else if (step.do === "clip") c.clip(step.path);
    else {
      c.fillStyle = haze || dusk ? toned(step.color, haze, dusk) : step.color;
      c.fill(step.path);
    }
  }
}

export type Look = {
  width: number;
  height: number;
  pixels: number;
  way: Way;
  z: number;
  /** Where the horizon is, as a part of the height */
  horizon: number;
  /** How solid the far end is. Behind it is the page. */
  backdrop: number;
  /** How solid the panther's tree is. The view stops in front of it. */
  home?: number;
  /** Turns the view aside, in radians */
  aside?: number;
  /** Drawn among the things, at its own distance */
  bird?: {
    z: number;
    draw: (place: { x: number; y: number; scale: number; turn: number }) => void;
    x: number;
    y: number;
  };
};

const turnAt = (way: Way, z: number) => Math.atan((way.x(z + 3.2) - way.x(z - 0.4)) / 3.6);
const bankAt = (way: Way, z: number) => way.bank * (turnAt(way, z + 1.4) - turnAt(way, z - 0.6));

/** CSS pixels in a meter that is a meter away */
export const focal = (width: number, height: number) => 0.62 * Math.max(width, height * 1.05);

/** Draws the forest as the falcon sees it. */
export function drawForest(c: Canvas, look: Look) {
  const { width, height, pixels, way, z, horizon, backdrop, bird } = look;
  const f = focal(width, height);
  const turn = turnAt(way, z) * 0.85 + (look.aside ?? 0);
  const bank = bankAt(way, z);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const [x, y] = [way.x(z), way.y(z)];
  const middle = horizon * height;
  // The world leans the other way.
  const lean = -bank;
  const [a, b] = [Math.cos(lean) * pixels, Math.sin(lean) * pixels];
  const base = (px: number, py: number, sx: number, sy = sx) => {
    // px and py count from the point that the view turns around: the middle of the horizon.
    c.setTransform(
      a * sx,
      b * sx,
      -b * sy,
      a * sy,
      pixels * (width / 2) + a * px - b * py,
      pixels * middle + b * px + a * py,
    );
  };

  if (backdrop > 0) {
    c.globalAlpha = backdrop;
    base(0, 0, 1);
    c.fillStyle = "#dcb2bb";
    c.fillRect(-width * 1.5, -height * 3, width * 3, height * 6);
    const size = (f / 0.62 / 1920) * (1 + 0.5 * (z / END));
    base(-Math.tan(turn) * f, -40 * size, size);
    replay(c, far, 0, 0);
    // The forest floor
    for (const [distance, color] of [
      [34, "#6f9f8c"],
      [15, "#64988c"],
      [6, "#5a8f88"],
    ] as const) {
      base(0, 0, 1);
      const top = (f * y) / distance;
      c.fillStyle = color;
      c.fillRect(-width * 1.5, top, width * 3, height * 3);
    }
    c.globalAlpha = 1;
  }

  // The tree at the end is the one in Get involved. When the view has stopped, it covers that one exactly.
  let homeLeft = look.home;
  const drawHome = () => {
    const solid = homeLeft!;
    homeLeft = undefined;
    const [size, scale] = [homeSize(width, height), f / HOME];
    const [dx, dz] = [-width / 2 / scale, END + HOME - z];
    const ahead = dx * sin + dz * cos;
    if (!solid || ahead > 36) return;
    base(((dx * cos - dz * sin) * f) / ahead, (y * f) / ahead, (size * HOME) / ahead);
    c.globalAlpha = solid * Math.min(1, (36 - ahead) / 5);
    replay(c, homeTree, Math.round(36 * eased(4, 34, ahead) ** 0.8), 0);
    c.globalAlpha = 1;
  };

  let birdLeft = bird;
  const drawBird = () => {
    const { x: bx, y: by, z: bz, draw } = birdLeft!;
    birdLeft = undefined;
    const [dx, dz] = [bx - x, bz - z];
    const [across, ahead] = [dx * cos - dz * sin, dx * sin + dz * cos];
    if (ahead < 0.2) return;
    const scale = f / ahead;
    base(across * scale, (y - by) * scale, 1);
    draw({ x: 0, y: 0, scale, turn: turnAt(way, bz) - turn });
  };

  for (const thing of way.things) {
    if (birdLeft && thing.z < birdLeft.z) drawBird();
    if (homeLeft !== undefined && thing.z < END + HOME) drawHome();
    const [dx, dz] = [thing.x - x, thing.z - z];
    const ahead = dx * sin + dz * cos;
    const isPatch = thing.drawing === patches[0] || thing.drawing === patches[1];
    if (ahead < (isPatch ? 1.2 : 0.16) || ahead > 36) continue;
    const scale = f / ahead;
    const across = (dx * cos - dz * sin) * scale;
    const grown = (scale / 100) * (thing.size ?? 1);
    if (Math.abs(across) - thing.drawing.half * grown > width * 0.75) continue;
    base(across, (y - thing.y) * scale, thing.flip ? -grown : grown, isPatch ? (0.26 * f * y) / ahead ** 2 : grown);
    const haze = Math.round(40 * 0.9 * eased(4, 34, ahead) ** 0.8);
    const dusk = Math.round(40 * 0.42 * (1 - eased(0.5, 3.4, ahead)));
    c.globalAlpha = Math.min(1, (36 - ahead) / 5) * (isPatch || thing.z > END ? backdrop : 1);
    replay(c, thing.drawing, haze, dusk);
    c.globalAlpha = 1;
  }
  if (homeLeft !== undefined) drawHome();
  if (birdLeft) drawBird();
}

/** A trunk right in front of the view, which hides the edge between two scenes. `x` is its middle, in CSS pixels. */
export function drawNearTrunk(c: Canvas, width: number, height: number, pixels: number, x: number) {
  const size = nearTrunk(width, height) / trunks[1].half;
  c.setTransform(size * pixels, 0, 0, size * pixels, x * pixels, height * 1.75 * pixels);
  replay(c, trunks[1], 0, 17);
}
/** Half as wide as the room it needs */
export const nearTrunk = (width: number, height: number) => 0.3 * Math.max(width, height * 0.8);
