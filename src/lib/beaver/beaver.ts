import { mixed } from "@/lib/falcon/ink";
import { smooth, type Canvas, type Point } from "@/lib/river/shapes";
import { brush, cut, fill, fur, inside, leafy, onBothSides, rim, type Mark } from "./pen";
import { clockwise, ellipse, Pen, rounded } from "@/lib/panther/pen";
import { outlineOf, paintBand, tube } from "@/lib/panther/tube";
import { drawFoam } from "./ripples";
import { COARSE, chartOf, curve, fillAll, Shown, Solid, patchOf, trace, clipped, type Chart, type Patch } from "./solid";
import { add, dot, eye, mix, place, seen, toward, turned, unit, upright, type Frame, type Vec } from "./space";

export type Pose = {
  /** Its middle, over the water. 0 is the surface. */
  at: Vec;
  /** Turned to its left, leaning back, rolled around its spine, and tipped to its side, in radians */
  yaw: number;
  pitch: number;
  roll: number;
  lean: number;
  headYaw: number;
  headPitch: number;
  headLean: number;
  /** 0 is a smile with closed eyes, 1 is open */
  eyes: number;
  gaze: Point;
  /** 0 is closed with a smile, 1 is wide open */
  mouth: number;
  bite: number;
  /** How full its cheeks are */
  puff: number;
  /** Its ears, 0 up and 1 folded back in bliss */
  ears: number;
  /** Where its paws are, as its body sees them */
  left: Vec;
  right: Vec;
  /** How far its feet stick up */
  kickLeft: number;
  kickRight: number;
  tail: number;
  tailSide: number;
  /** The leaf in its paws: how much of it is there, and how much is eaten */
  leaf: number;
  eaten: number;
};

export const rest: Pose = {
  at: [0, 0, 0],
  yaw: 0,
  pitch: 0,
  roll: 0,
  lean: 0,
  headYaw: 0,
  headPitch: 0,
  headLean: 0,
  eyes: 1,
  gaze: [0, 0],
  mouth: 0,
  bite: 0,
  puff: 0,
  ears: 0,
  left: [-66, 6, 214],
  right: [66, 6, 214],
  kickLeft: 0,
  kickRight: 0,
  tail: 0,
  tailSide: 0,
  leaf: 0,
  eaten: 0,
};

const belly = new Solid([222, 236, 196], ([x, y, z]) => {
  const wide = 1 - 0.13 * y - 0.05 * y * y;
  return [222 * x * wide, 236 * y, 196 * z * wide];
});
const bellyChart = chartOf([222, 236]);

/** Its cheeks are the widest part, and its crown is a little flat. */
const skull = new Solid([222, 168, 178], ([x, y, z]) => {
  const low = smooth((0.55 - y) / 1.1);
  const wide = 0.9 + 0.17 * low - 0.1 * Math.max(0, -y - 0.55);
  return [222 * x * wide, 168 * y * (y > 0 ? 0.96 : 1), 178 * z * (0.96 + 0.08 * low)];
});
/** With a mouth full of leaves */
const stuffed = new Solid([244, 172, 196], (u) => {
  const [x, y, z] = skull.form(u);
  const cheek = Math.exp(-(((u[1] + 0.42) / 0.5) ** 2)) * smooth(Math.abs(u[0]) * 1.7) * smooth(u[2] + 0.6);
  return [x * (1 + 0.15 * cheek), y - 16 * cheek, z + 42 * cheek];
});
const face = chartOf([222, 166]);
const snout = new Solid([98, 62, 58], undefined, COARSE);
const snoutChart = chartOf([98, 62]);
const nose = new Solid([50, 34, 30], ([x, y, z]) => [50 * x * (1 + 0.22 * y), 34 * y, 30 * z], COARSE);
const ear = new Solid([42, 42, 20], undefined, COARSE);
const earChart = chartOf([42, 42]);
const innerEar = [ellipse(0, 6, 27, 29), ellipse(3, 10, 19, 21)].map((shape) => patchOf(shape.map(earChart)));
const foot = new Solid(
  [58, 74, 20],
  ([x, y, z]) => {
    const toes = y > 0 ? 0.1 * y * Math.cos(Math.atan2(x, y) * 5) : 0;
    const wide = 0.72 + 0.32 * smooth((y + 0.8) / 1.4);
    return [58 * x * wide * (1 + toes), 74 * y * (1 + toes), 20 * z];
  },
  [18, 32],
);
const footChart = chartOf([58, 74]);
const paddle = new Solid(
  [92, 150, 20],
  ([x, y, z]) => {
    const wide = 0.42 + 0.62 * smooth((0.75 - y) / 1.1);
    return [92 * x * wide, 150 * y, 20 * z];
  },
  [18, 28],
);
const paddleChart = chartOf([92, 150]);

const around = (degrees: number, up: number): Vec => {
  const flat = Math.sqrt(Math.max(0, 1 - up * up));
  return [Math.sin((degrees * Math.PI) / 180) * flat, up, Math.cos((degrees * Math.PI) / 180) * flat];
};
const flip = (v: Vec): Vec => [-v[0], v[1], v[2]];
const flipped = (patch: Patch) => patchOf(patch.map(flip));
/** A smooth outline with corners, and then onto a solid */
const drawn = (chart: Chart, marks: Mark[]) => patchOf(cut(marks).map(chart));
const wrapped = (marks: [degrees: number, up: number, corner?: 1][]) =>
  patchOf(
    cut(marks.map(([a, b, corner]): Mark => (corner ? [a, b * 100, 1] : [a, b * 100]))).map(([a, b]) => around(a, b / 100)),
  );
const bothSides = (patches: Patch[]) => patches.flatMap((patch) => [patch, flipped(patch)]);

const bib = drawn(bellyChart, [
  [0, -250],
  [92, -206],
  [150, -128],
  [172, -30],
  [160, 50, 1],
  [146, 42],
  [150, 110, 1],
  [120, 92],
  [134, 190, 1],
  [92, 222],
  [0, 246],
  [-92, 222],
  [-134, 190, 1],
  [-120, 92],
  [-150, 110, 1],
  [-146, 42],
  [-160, 50, 1],
  [-172, -30],
  [-150, -128],
  [-92, -206],
]);
/** White between the strokes of its coat, as in the logo */
const stripes = bothSides([
  wrapped([
    [84, 0.72, 1],
    [100, 0.4],
    [104, 0.02],
    [96, -0.42, 1],
    [116, -0.1],
    [120, 0.3],
    [106, 0.58],
  ]),
  wrapped([
    [122, 0.76, 1],
    [134, 0.46],
    [136, 0.2],
    [130, -0.08, 1],
    [146, 0.14],
    [149, 0.42],
    [140, 0.64],
  ]),
]);
const hairs: [degrees: number, up: number, turn: number, length: number, color: "light" | "shade"][] = [
  [172, 0.5, 4, 0.2, "light"],
  [-160, 0.3, -6, 0.2, "shade"],
  [166, 0.05, 4, 0.22, "light"],
  [-172, -0.15, 0, 0.2, "light"],
  [150, -0.3, -4, 0.2, "shade"],
  [-146, -0.2, 4, 0.2, "light"],
  [178, -0.5, 0, 0.18, "shade"],
];

/** The white of its face. Everything else on its head is blue. */
const masks = bothSides([
  (() => {
    const right: Mark[] = [
      [0, 34],
      [34, 14],
      [38, -18],
      [52, -52],
      [82, -80],
      [126, -92],
      [170, -84],
      [206, -56],
      [236, -34, 1],
      [226, -8],
      [258, 20, 1],
      [240, 44],
      [262, 84, 1],
      [220, 100],
      [200, 150, 1],
      [150, 176],
      [80, 200],
      [0, 206],
    ];
    // One half at a time never reaches all the way around the back. The halves overlap a little in the middle.
    return drawn(face, [[-3, 120, 1], [-3, 34, 1], ...right.slice(1), [-3, 206, 1], [-3, 120, 1]]);
  })(),
]);
/** The red of the logo, sweeping back in two points */
const sweep = drawn(face, [
  [126, 66, 1],
  [152, 38],
  [196, 20],
  [252, 14, 1],
  [240, 44],
  [218, 54, 1],
  [238, 74],
  [256, 104, 1],
  [208, 96],
  [166, 84],
]);
const sweepShade = drawn(face, [
  [122, 74],
  [166, 62],
  [222, 60],
  [280, 70],
  [280, 130],
  [118, 130],
]);
const sweeps = [
  [sweep, sweepShade],
  [flipped(sweep), flipped(sweepShade)],
];

const tuft: [from: Vec, bend: Vec, tip: Vec, half: number][] = [
  [[-22, 140, 50], [-4, 196, 34], [44, 204, 40], 34],
  [[18, 140, 44], [44, 184, 30], [92, 182, 34], 30],
  [[-40, 138, 40], [-34, 186, 20], [4, 214, 20], 30],
];

const leafShape = cut([
  [-34, -170, 1],
  [-66, -60],
  [-88, 14],
  [-86, 62],
  [-62, 118],
  [-26, 152],
  [16, 172, 1],
  [54, 128],
  [82, 76],
  [82, 14],
  [58, -60],
  [34, -170, 1],
]);
const leafShade = cut([
  [0, -180],
  [4, 20],
  [16, 180],
  [-110, 180],
  [-110, -180],
]);

export function framesOf({ at, yaw, pitch, roll, lean, headYaw, headPitch, headLean, bite }: Pose) {
  const body = turned(upright, at, yaw, pitch, roll, lean);
  const neck = turned(body, [0, 176, 18], headYaw, headPitch + bite * 0.05, 0, headLean);
  return { body, head: { ...neck, at: place(neck, [0, 92, 34]) } };
}

/** Where its teeth are, in space */
export const mouthOf = (head: Frame) => place(head, [0, -112, 176]);

const widthOf = (loops: Point[][]) => {
  const across = loops.flatMap((loop) => loop.map(([x]) => x));
  return Math.max(...across) - Math.min(...across);
};

type Part = { near: number; draw: () => void };

const RIM = 8;

export class Drawing {
  private readonly pen: Pen;
  readonly body: Shown;
  readonly head: Shown;
  readonly headFrame: Frame;
  private readonly bodyFrame: Frame;
  /** What is already painted, so that parts can throw their shadow on it */
  private below: Point[][] = [];

  constructor(
    private readonly c: Canvas,
    private readonly pose: Pose,
    private readonly water = 0,
  ) {
    this.pen = new Pen(c);
    const { body, head } = framesOf(pose);
    this.bodyFrame = body;
    this.body = new Shown(belly, body, water);
    this.headFrame = head;
    this.head = new Shown(skull.blended(stuffed, pose.puff), head, water);
  }

  /** Where the water touches its body and its head, when they're seen from above */
  get waterline() {
    return [...this.body.waterline, ...this.head.waterline];
  }

  /** Whether a place on the canvas is on its body or its head */
  covers(c: Canvas, [x, y]: Point) {
    c.save();
    c.resetTransform();
    trace(c, [...this.body.outline, ...this.head.outline]);
    const inside = c.isPointInPath(x, y);
    c.restore();
    return inside;
  }

  get mouth() {
    return seen(mouthOf(this.headFrame));
  }

  /** A place on its crown, from its left ear (-1) to its right one (1) */
  overHead(across: number): Point {
    const [x, y] = seen(this.headFrame.at);
    return [x + across * 150, y - 150];
  }

  /** A solid with its cream edge, its shadow on what's behind it, its light and its shade */
  private solid(
    shown: Shown,
    tones: [base: string, shade: string, light: string],
    [darkTo, lightFrom]: Point,
    details?: () => void,
    shadow = 0,
  ) {
    const { c } = this;
    if (shown.hidden) return;
    // A toe that only just breaks the surface would look like a speck.
    if (shown.waterline.length && widthOf(shown.outline) < 46) return;
    this.touch(shown.outline);
    if (shadow) clipped(c, this.below, () => fillAll(c, shown.outline, fur.darkest, -shadow, shadow * 0.8));
    trace(c, shown.outline);
    c.lineJoin = "round";
    c.lineWidth = RIM * 2;
    c.strokeStyle = fur.rim;
    c.stroke();
    fillAll(c, shown.outline, tones[0]);
    clipped(c, shown.outline, () => {
      fillAll(c, shown.darker(darkTo), tones[1]);
      fillAll(c, shown.lighter(lightFrom), tones[2]);
      details?.();
    });
    this.below.push(...shown.outline);
    shown.waterline.forEach((loop) => drawFoam(c, loop));
  }

  /** A soft shadow where a part touches what's behind it */
  private touch(loops: Point[][]) {
    const { c } = this;
    clipped(c, this.below, () => {
      trace(c, loops, -5, 5);
      c.lineJoin = "round";
      c.lineWidth = RIM * 2 + 20;
      c.strokeStyle = "rgba(18, 48, 90, 0.2)";
      c.stroke();
    });
  }

  /** A patch of another color, with its own shade */
  private patch(shown: Shown, shape: Patch, color: string, shade?: string, darkTo = 0) {
    const loops = shown.onto(shape);
    if (!loops.length) return;
    fillAll(this.c, loops, color);
    if (shade) clipped(this.c, loops, () => fillAll(this.c, shown.darker(darkTo), shade));
  }

  private line(shown: Shown, directions: Vec[], width: number, color: string, startTaper = 0.3, endTaper = 0.6) {
    if (directions.some((d) => shown.faces(d) < 0)) return;
    brush(
      this.c,
      directions.map((d) => shown.at(d)),
      width,
      color,
      startTaper,
      endTaper,
    );
  }

  draw() {
    const { headFrame, bodyFrame } = this;
    const parts: Part[] = [];
    const nearOf = (frame: Frame, p: Vec) => dot(place(frame, p), eye);
    const bodyNear = nearOf(bodyFrame, [0, 0, 0]);
    const headNear = nearOf(headFrame, [0, 0, 0]);
    parts.push({ near: bodyNear, draw: () => this.drawBody() });
    parts.push({ near: headNear + 40, draw: () => this.drawHead() });
    for (const side of [-1, 1] as const) {
      const paw = side < 0 ? this.pose.left : this.pose.right;
      const middle = mix([side * 170, 90, 60], paw, 0.6);
      const outside = dot(toward(bodyFrame, unit([middle[0] / 222, middle[1] / 400, middle[2] / 196])), eye);
      parts.push({
        near: outside > -0.12 ? Math.max(bodyNear, headNear - 41) + 1 + nearOf(bodyFrame, paw) * 0.001 : bodyNear - 100,
        draw: () => this.drawArm(side, paw),
      });
      parts.push({
        near: outside > -0.12 ? 3100 + nearOf(bodyFrame, paw) * 0.01 : bodyNear - 99,
        draw: () => this.drawPaw(side, paw),
      });
      const kick = side < 0 ? this.pose.kickLeft : this.pose.kickRight;
      const footFrame = turned(
        bodyFrame,
        [side * 108, -196, 60 + 40 * kick],
        side * 0.35,
        0.5 - 0.9 * kick,
        0,
        -side * 0.25,
      );
      const at = place(footFrame, [0, 52, 30]);
      parts.push({ near: dot(at, eye) + 60, draw: () => this.drawFoot({ ...footFrame, at }) });
    }
    const tailFrame = turned(bodyFrame, [0, -186, -70], 0, -0.5 - this.pose.tail, 0, this.pose.tailSide);
    const tailAt = { ...tailFrame, at: place(tailFrame, [0, -140, 0]) };
    parts.push({ near: dot(tailAt.at, eye) - 60, draw: () => this.drawTail(tailAt) });
    if (this.pose.leaf > 0) parts.push({ near: 3050, draw: () => this.drawLeaf() });
    parts.sort((a, b) => a.near - b.near).forEach(({ draw }) => draw());
  }

  private drawBody() {
    const { body } = this;
    this.solid(
      body,
      [fur.navy, fur.shade, fur.light],
      [-0.12, 0.8],
      () => {
        for (const stripe of stripes) {
          this.patch(body, stripe, fur.white, fur.whiteShade, 0.1);
        }
        for (const [degrees, up, turn, length, color] of hairs) {
          this.line(
            body,
            [around(degrees, up), around(degrees + turn * 0.7, up - length / 2), around(degrees + turn, up - length)],
            13,
            fur[color],
            0.3,
            0.75,
          );
        }
        this.patch(body, bib, fur.white, fur.whiteShade, 0.12);
      },
      14,
    );
  }

  private drawTail(frame: Frame) {
    const shown = new Shown(paddle, frame, this.water);
    this.solid(shown, [fur.shade, fur.darkest, fur.navy], [-0.5, 0.55], () => {
      for (const back of [1, -1]) {
        for (let i = -5; i <= 5; i++) {
          for (const slope of [1, -1]) {
            const marks = [-1, -0.5, 0, 0.5, 1].map((t): Vec => {
              const [x, y, z] = paddleChart([t * 88, i * 40 + slope * t * 62]);
              return [x, y, z * back];
            });
            if (shown.faces([0, 0, back]) > 0)
              brush(
                this.c,
                marks.map((mark) => shown.at(mark)),
                5,
                fur.light,
                0,
                0,
              );
          }
        }
      }
    });
  }

  private drawFoot(frame: Frame) {
    const shown = new Shown(foot, frame, this.water);
    this.solid(shown, [fur.red, fur.redShade, "#d6505a"], [0.05, 0.86], () => {
      for (const x of [-20, 20])
        for (const back of [1, -1]) {
          const marks = (
            [
              [x * 0.5, 10],
              [x * 0.9, -26],
              [x * 1.25, -60],
            ] as Point[]
          ).map((p): Vec => {
            const [a, b, z] = footChart(p);
            return [a, b, z * back];
          });
          this.line(shown, marks, 6, fur.redShade, 0.4, 0);
        }
    });
  }

  private drawEar(side: 1 | -1) {
    const { ears } = this.pose;
    const frame = turned(
      this.headFrame,
      [side * (142 + 8 * ears), 122 - 16 * ears, -6],
      side * (0.3 + 0.5 * ears),
      0.1,
      0,
      -side * (0.25 + 0.6 * ears),
    );
    const shown = new Shown(ear, frame, this.water);
    this.solid(shown, [fur.navy, fur.shade, fur.light], [-0.1, 0.92], () => {
      this.patch(shown, innerEar[0], fur.redShade);
      this.patch(shown, innerEar[1], fur.red);
    });
  }

  private drawHead() {
    const { c, head, headFrame, pose } = this;
    if (head.hidden) return;
    const facing = dot(headFrame.front, eye);
    if (facing > -0.2) ([-1, 1] as const).forEach((side) => this.drawEar(side));
    this.drawTuft(true);
    this.drawSnout(true);
    this.solid(
      head,
      [fur.navy, fur.shade, fur.light],
      [-0.1, 0.8],
      () => {
        this.line(head, [face([-14, -124]), face([-20, -88]), face([-12, -50])], 11, fur.shade, 0.3, 0.7);
        this.line(head, [face([14, -128]), face([22, -94]), face([16, -60])], 11, fur.light, 0.3, 0.7);
        masks.forEach((mask) => this.patch(head, mask, fur.white, fur.whiteShade, -0.02));
        for (const [red, shade] of sweeps) {
          const loops = head.onto(red);
          fillAll(c, loops, fur.red);
          if (loops.length) clipped(c, loops, () => fillAll(c, head.onto(shade), fur.redShade));
        }
        this.drawMouthInside();
        onSides((side) =>
          head.card(c, face, [side * 98, -20], () => {
            c.scale(side, 1);
            drawEye(c, side, pose.eyes, pose.gaze);
          }),
        );
      },
      20,
    );
    this.drawTuft(false);
    this.drawSnout(false);
    if (facing <= -0.2) ([-1, 1] as const).forEach((side) => this.drawEar(side));
  }

  /** The tuft on its crown, first its edge and then its colors */
  private drawTuft(edge: boolean) {
    const { c, headFrame, pen } = this;
    if (place(headFrame, [0, 170, 40])[1] < this.water) return;
    const locks = tuft.map(([from, bend, tip, half]) => {
      const line = [from, bend, tip].map((p) => seen(place(headFrame, p)));
      return tube(line.map(([x, y], i): [number, number, number] => [x, y, [half, half * 0.72, 1][i]]));
    });
    const loops = locks.map(outlineOf);
    if (edge) {
      trace(c, loops);
      c.lineJoin = "round";
      c.lineWidth = RIM * 2;
      c.strokeStyle = fur.rim;
      c.stroke();
      fillAll(c, loops, fur.navy);
      return;
    }
    if (dot(headFrame.front, eye) < -0.35) return;
    fillAll(c, loops, fur.navy);
    locks.forEach((lock, i) =>
      paintBand(
        pen,
        lock,
        i === 2 ? { color: fur.shade, from: -1, to: 0.2, thin: 0.3 } : { color: fur.light, from: 1, to: 0.1, thin: 0.3 },
      ),
    );
  }

  private get snoutFrame(): Frame {
    const { bite, mouth } = this.pose;
    return { ...this.headFrame, at: place(this.headFrame, [0, -52 - bite * 5 + mouth * 6, 148]) };
  }

  /** Under its snout: its open mouth, or nothing */
  private drawMouthInside() {
    const { c, head, pose } = this;
    if (pose.mouth < 0.05) return;
    head.card(c, face, [0, 100], () => {
      const deep = 74 * pose.mouth;
      const shape = rounded(
        [
          [-50, -26],
          [0, -34],
          [50, -26],
          [46, deep * 0.55],
          [26, deep],
          [0, deep + 6],
          [-26, deep],
          [-46, deep * 0.55],
        ],
        8,
      );
      rim(c, shape, 6, fur.darkest);
      fill(c, shape, "#5c1b36");
      inside(c, shape, () => fill(c, ellipse(0, deep + 4, 34, 26 * pose.mouth + 4), "#e58a86"));
    });
  }

  private drawSnout(edge: boolean) {
    const { c, pose } = this;
    const frame = this.snoutFrame;
    const shown = new Shown(snout, frame, this.water);
    const tip = new Shown(nose, { ...frame, at: place(frame, [0, 34, 44]) }, this.water);
    if (dot(frame.front, eye) < -0.25) return;
    if (edge) {
      trace(c, [...shown.outline, ...tip.outline]);
      c.lineJoin = "round";
      c.lineWidth = RIM * 2;
      c.strokeStyle = fur.rim;
      c.stroke();
      return;
    }
    const teethAt = place(frame, [0, -34 - 5 * pose.bite, 34]);
    if (teethAt[1] > this.water + 20 && dot(frame.front, eye) > -0.1) {
      const [x, y] = seen(teethAt);
      const [ax, ay] = seen(toward(frame, [1, 0, 0]));
      const [bx, by] = seen(toward(frame, [0, -1, 0]));
      c.save();
      // They dip into the water while it swims.
      c.beginPath();
      c.rect(-2000, -2000, 4000, 2000 + seen([0, this.water, teethAt[2]])[1]);
      c.clip();
      c.transform(ax, ay, bx, by, x, y);
      const teeth = cut([
        [-34, -10],
        [0, -16],
        [34, -10],
        [33, 32],
        [28, 52, 1],
        [4, 53, 1],
        [0, 45, 1],
        [-4, 53, 1],
        [-28, 52, 1],
        [-33, 32],
      ]);
      rim(c, teeth, 5, fur.darkest);
      fill(c, teeth, fur.white);
      inside(c, teeth, () =>
        fill(
          c,
          [
            [-40, -20],
            [40, -20],
            [40, 12],
            [-40, 12],
          ],
          "#d9d2dc",
        ),
      );
      brush(
        c,
        [
          [0, -14],
          [0, 18],
          [0, 50],
        ],
        5,
        fur.darkest,
        0,
        0,
      );
      c.restore();
    }
    // Two soft cheeks around the mouth. They only have a line below, where the smile is.
    fillAll(c, shown.outline, fur.white);
    clipped(c, shown.outline, () => {
      fillAll(c, shown.darker(-0.28), fur.whiteShade);
      for (const side of [1, -1]) {
        const smile = (
          [
            [0, 8],
            [4, 26],
            [24, 44],
            [52, 42],
            [76, 24],
            [90, 2],
          ] as Point[]
        ).map(([x, y]) => snoutChart([side * x, y]));
        const front = smile.filter((d) => shown.faces(d) > 0.02);
        if (front.length > 2)
          brush(
            c,
            front.map((d) => shown.at(d)),
            10,
            fur.darkest,
            0.05,
            0.4,
          );
        for (const [x, y] of [
          [50, 4],
          [68, -2],
          [62, 16],
        ]) {
          const spot = snoutChart([side * x, y]);
          if (shown.faces(spot) > 0.1) fill(c, ellipse(...shown.at(spot), 3.6, 3.6, 12), fur.whiskers);
        }
      }
    });
    if (tip.hidden) return;
    fillAll(c, tip.outline, fur.darkest);
    clipped(c, tip.outline, () => tip.card(c, chartOf([50, 34]), [17, -14], () => fill(c, ellipse(0, 0, 14, 7), fur.shine)));
  }

  private drawArm(side: 1 | -1, paw: Vec) {
    const { c } = this;
    const line = this.armLine(side, paw);
    const dry = line.filter(([, y]) => y > this.water - 6);
    if (dry.length < 5) return;
    const slices = tube(
      dry
        .filter((_, i) => i % 3 === 0 || i === dry.length - 1)
        .map((p, i, all): [number, number, number] => [...seen(p), mixed(48, 36, i / (all.length - 1))]),
    );
    // Seen from its end, an arm is short and wide. Circles along it keep that round.
    const rounds = slices
      .filter((_, i) => i % 4 === 0)
      .map(({ x, y }, i, all) => clockwise(ellipse(x, y, mixed(47, 35, i / (all.length - 1 || 1)))));
    const loops = [outlineOf(slices), ...rounds];
    // It comes out of the water where its lowest dry part is.
    const lowest = dry.reduce((low, p) => (p[1] < low[1] ? p : low));
    c.save();
    const wet = dry.length < line.length;
    if (wet) {
      c.beginPath();
      c.rect(-2000, -2000, 4000, 2000 + seen([0, this.water, lowest[2]])[1] + 6);
      c.clip();
    }
    this.touch(loops);
    trace(c, loops);
    c.lineJoin = "round";
    c.lineWidth = RIM * 1.6;
    c.strokeStyle = fur.rim;
    c.stroke();
    fillAll(c, loops, fur.shade);
    clipped(c, loops, () => fillAll(c, loops, fur.navy, 15, -12));
    c.restore();
    const [x, y] = seen(lowest);
    if (wet) drawFoam(c, ellipse(x, y, 44, 10));
  }

  private armLine(side: number, paw: Vec) {
    const shoulder: Vec = [side * 160, 74, 62];
    const elbow = add(mix(shoulder, paw, 0.45), [side * 1, -0.55, 0.3], 40);
    return curve([shoulder, elbow, paw], 8).map((p) => place(this.bodyFrame, p as Vec));
  }

  private drawPaw(side: 1 | -1, paw: Vec) {
    const pawAt = place(this.bodyFrame, paw);
    if (pawAt[1] < this.water - 10) return;
    const line = this.armLine(side, paw);
    const wrist = seen(line[line.length - 5]);
    const [x, y] = seen(pawAt);
    drawPaw(this.c, x, y, Math.atan2(y - wrist[1], x - wrist[0]));
  }

  private drawLeaf() {
    const { c, headFrame, bodyFrame, pose } = this;
    const held = seen(place(bodyFrame, mix(pose.left, pose.right, 0.5)));
    const mouth = seen(mouthOf(headFrame));
    // Its paws bring it to its mouth. Until then it's just over its paws.
    const near = Math.min(1, 105 / (Math.hypot(mouth[0] - held[0], mouth[1] - held[1]) || 1));
    const [x, y] = [mixed(held[0], mouth[0], near), mixed(held[1], mouth[1], near)];
    const size = 0.78 * pose.leaf;
    const up = -170 + 240 * pose.eaten;
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(held[1] - y, held[0] - x) - Math.PI / 2);
    c.scale(size, size);
    c.translate(0, -up - 14);
    const edge: Point[] = [
      [-104, up + 20],
      [-52, up + 24],
      [-34, up + 4],
      [-14, up + 18],
      [4, up - 4],
      [22, up + 14],
      [40, up + 2],
      [58, up + 22],
      [104, up + 20],
    ];
    inside(c, [...edge, [120, 260], [-120, 260]], () => {
      rim(c, leafShape, 7, leafy.vein);
      fill(c, leafShape, leafy.light);
      inside(c, leafShape, () => {
        fill(c, leafShade, leafy.shade);
        brush(
          c,
          [
            [-2, -170],
            [2, 20],
            [16, 172],
          ],
          8,
          leafy.vein,
          0,
          0.4,
        );
        onBothSides(c, () => {
          for (const [ly, length] of [
            [-90, 40],
            [-48, 50],
            [-12, 58],
            [26, 64],
            [62, 64],
            [98, 50],
          ]) {
            brush(
              c,
              [
                [2, ly + 52],
                [length * 0.6, ly + 34],
                [length * 1.2, ly + 18],
              ],
              6,
              leafy.vein,
              0,
              0.8,
            );
          }
        });
        brush(c, edge, 10, leafy.vein, 0, 0);
      });
    });
    c.restore();
  }
}

const onSides = (draw: (side: 1 | -1) => void) => ([1, -1] as const).forEach(draw);

/** A soft paw with four short fingers that point along `angle` */
function drawPaw(c: Canvas, x: number, y: number, angle: number) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(0.9, 0.9);
  const fingers: [number, number, number][] = [
    [22, -30, -0.35],
    [33, -11, -0.1],
    [33, 11, 0.12],
    [22, 30, 0.38],
  ];
  const all = (width: number, color: string) => {
    c.lineCap = "round";
    c.lineWidth = width;
    c.strokeStyle = color;
    for (const [fx, fy, turn] of fingers) {
      c.beginPath();
      c.moveTo(0, fy * 0.8);
      c.lineTo(fx + 12 * Math.cos(turn), fy + 12 * Math.sin(turn));
      c.stroke();
    }
    c.lineCap = "butt";
  };
  const pad = ellipse(-6, 0, 38, 42);
  all(36, fur.darkest);
  rim(c, pad, 7, fur.darkest);
  all(22, fur.white);
  fill(c, pad, fur.white);
  c.rotate(-angle);
  inside(c, ellipse(Math.cos(angle) * -6, Math.sin(angle) * -6, 40, 44), () =>
    fill(c, ellipse(-22, 34, 44, 26), fur.whiteShade),
  );
  c.restore();
}

function drawEye(c: Canvas, side: 1 | -1, open: number, [right, down]: Point) {
  // Half-closed eyes look sly, so they go straight to a smile.
  if (open < 0.78) {
    brush(
      c,
      [
        [-40, 16],
        [-24, -9],
        [0, -19],
        [24, -9],
        [42, 18],
      ],
      16,
      fur.darkest,
      0.3,
      0.3,
    );
    return;
  }
  const lids = (
    [
      [-38, 9],
      [-34, -20],
      [-3, -38],
      [30, -26],
      [41, 4],
      [32, 25],
      [2, 32],
      [-29, 26],
    ] as Point[]
  ).map(([x, y]): Point => [x, y * open]);
  const eyeShape = rounded(lids, 8);
  rim(c, eyeShape, 3, fur.darkest);
  fill(c, eyeShape, fur.white);
  inside(c, eyeShape, () => {
    const [px, py] = [side * right * 11, -3 + down * 10];
    fill(c, ellipse(px, py, 32, 35), fur.darkest);
    fill(c, ellipse(px, py + 13, 21, 14), fur.iris);
    fill(c, ellipse(px + side * 11, py - 12, 11, 12), "#fff");
    fill(c, ellipse(px - side * 10, py + 11, 5, 5.5), "#cfe6f2");
  });
  brush(
    c,
    [
      [-42, 13 * open],
      [-35, -20 * open],
      [-3, -40 * open],
      [31, -28 * open],
      [49, 0],
    ],
    10,
    fur.darkest,
    0.35,
    0.35,
  );
}
