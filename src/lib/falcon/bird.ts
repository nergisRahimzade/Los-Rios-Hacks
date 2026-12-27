import type { Canvas } from "@/lib/river/shapes";
import { between, Camera, cross, dot, plus, times, unit, type Seen, type Spot, type View } from "./camera";
import { drawHead, hull } from "./head";
import { blend, eased, mixed, paint, paintEdge, plumage, TURN } from "./ink";

export type Pose = View & {
  /** Where the wings are in their beat, in turns: highest at 0, lowest at 0.5 */
  beat: number;
  /** How deep they beat. 1 is full power. */
  power: number;
  /** How far the tail swings */
  tail: number;
  /** Seconds, for the ruffling */
  time: number;
  /** How hard the wind pulls at the feathers. 1 is normal. */
  wind: number;
};

/** Thickness of the black contour */
const CONTOUR = 2.6;

/** The body from tail to neck: along, top, bottom, and how round it is */
const rings = [
  [712, 297, 311, 1.1], [735, 291, 315, 1.15], [765, 284, 319.5, 1.1], [800, 277.5, 323, 1.05], [840, 269, 325.5, 1.02],
  [880, 261, 327, 1], [920, 252.5, 328, 1], [960, 244.5, 328, 1], [1000, 241, 326, 0.98], [1030, 247, 322, 0.95],
  [1052, 262, 312, 0.9], [1066, 274, 304, 0.85],
];

function ringAt(x: number) {
  const along = Math.max(712, Math.min(1066, x));
  const i = Math.max(1, rings.findIndex(([start]) => start >= along));
  const [a, b] = [rings[i - 1], rings[i]];
  const t = (along - a[0]) / (b[0] - a[0]);
  const [top, bottom] = [mixed(a[1], b[1], t), mixed(a[2], b[2], t)];
  const half = (bottom - top) / 2;
  return { middle: top + half, half, width: half * mixed(a[3], b[3], t) };
}

/** A spot on the body. `angle` 0 is the back, and a quarter turn is the near side. */
function onBody(x: number, angle: number, height = 0): Spot {
  const { middle, half, width } = ringAt(x);
  return [x, middle - (half + height) * Math.cos(angle), (width + height) * Math.sin(angle)];
}

function outOfBody(x: number, angle: number) {
  const { half, width } = ringAt(x);
  return unit([0.12, -Math.cos(angle) * width, Math.sin(angle) * half]);
}

/** A feather's outline, and its colored middle: along it (0 to 1), and across it (-1 to 1) */
type FeatherShape = { whole: number[][]; middle: number[][] };

const flightFeather: FeatherShape = {
  whole: [[0, -0.45], [0.3, -0.62], [0.66, -0.5], [0.86, -0.28], [1, 0.16], [0.85, 0.5], [0.72, 0.86], [0.7, 0.6], [0.52, 1], [0.25, 0.9], [0, 0.5]],
  middle: [[0.03, -0.34], [0.32, -0.48], [0.62, -0.38], [0.8, 0.08], [0.63, 0.62], [0.58, 0.42], [0.38, 0.8], [0.03, 0.4]],
};
const coverFeather: FeatherShape = {
  whole: [[0, -0.5], [0.35, -1], [0.75, -0.7], [0.68, -0.42], [1, 0], [0.74, 0.72], [0.35, 1], [0, 0.5]],
  middle: [[0, -0.42], [0.35, -0.88], [0.67, -0.63], [0.61, -0.3], [0.92, 0], [0.69, 0.62], [0.35, 0.88], [0, 0.42]],
};

const shades = new Map<string, string>();
function remembered(key: string, make: () => string) {
  let color = shades.get(key);
  if (!color) shades.set(key, (color = make()));
  return color;
}

/** A color turned toward the light or the shade in four steps, so the tones stay flat */
function tone(color: string, light: number) {
  if (light > 0.62) return remembered(`${color} lit`, () => blend(color, "#b4ecf4", 0.36));
  if (light > 0.1) return color;
  if (light > -0.42) return remembered(`${color} dim`, () => blend(color, "#24609a", 0.46));
  return remembered(`${color} dark`, () => blend(color, "#23306a", 0.7));
}
const shaded = (color: string) => remembered(`${color} shaded`, () => blend(color, "#24497a", 0.26));

/** Lies over the falcon's back in rows, like roof tiles: along, length, how many around, turned by, color. */
const bodyRows: [x: number, length: number, count: number, turned: number, color: string][] = [
  [818, 112, 7, 0, "#2f76a3"], [884, 118, 7, 0.5, "#3580ab"], [946, 118, 8, 0, "#3f8db2"], [1004, 114, 8, 0.5, "#74b8d1"], [1046, 92, 8, 0, "#8fc7da"],
];

/** Lies over the root of the wing, so it grows out of the body: along, length, angle, width, color, height. */
const shoulderFeathers: [x: number, length: number, angle: number, width: number, color: string, height: number][] = [
  [966, 82, 0.62, 0.36, "#3f8db2", 5], [1002, 92, 1.28, 0.36, "#5fa9c6", 8], [1008, 96, 0.86, 0.36, "#7dbdd3", 9],
  [1016, 84, 0.42, 0.34, "#7dbdd3", 6], [1040, 82, 1.1, 0.36, "#8fc7da", 8], [1048, 84, 0.66, 0.36, "#8fc7da", 7],
];

/** Length of the arm, and of the whole wing's bones */
const ARM = 86;
const SPAN = 214;

/** The long feathers from the wing's tip inward: along the bones, angle back from them, length, and half the width */
const quills = [
  ...Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    return [mixed(212, 100, t), mixed(0.05, 1.26, t ** 0.86), mixed(94, 86, t) + 10 * Math.sin(t * 2.4), mixed(10.5, 14, t)];
  }),
  ...Array.from({ length: 5 }, (_, i) => {
    const t = i / 4;
    return [mixed(83, 4, t), mixed(1.36, 1.78, t), mixed(82, 88, t), 16.5];
  }),
];

/** The three layers of a wing: long feathers, shorter ones over them, and the smallest at the front */
const wingLayers = [
  { shape: flightFeather, length: 1, width: 1, height: 0, bend: 8, edge: 0.9, above: "#3a83aa", below: "#6fb0cb" },
  { shape: coverFeather, length: 0.56, width: 1.02, height: 2.2, bend: 4, edge: 1, above: "#4f9dbf", below: "#a9d5e1" },
  { shape: coverFeather, length: 0.34, width: 0.98, height: 4.4, bend: 2, edge: 1, above: "#8fc7da", below: "#d9edf0" },
];

/** A place along the wing: the bone, which way it runs, which way the feathers point back, and which way is up */
type Joint = { spot: Spot; along: Spot; back: Spot; up: Spot };

const footShape = [[756, 314], [822, 318], [816, 331.4], [784, 341.6], [735, 350.6], [751, 341.8], [725, 340.6], [745, 332.8], [725, 327.6], [748, 320.6]];
const claws = [
  [[784, 321.4], [748, 323.4], [751, 326], [746, 328.6]],
  [[792, 326.8], [750, 332.4], [754, 334.8], [749, 338]],
  [[797, 332.4], [760, 339.6], [763, 341.4], [757, 344.2]],
];

/** One frame of the falcon. It is a real solid: a round body, and wings built from bones and single feathers. */
class Falcon {
  private readonly camera: Camera;

  constructor(
    private readonly c: Canvas,
    private readonly pose: Pose,
  ) {
    this.camera = new Camera(pose);
  }

  draw() {
    const { c, pose } = this;
    c.lineJoin = "miter";
    c.miterLimit = 4;
    c.lineCap = "butt";
    const [far, near] = [this.wing(-1), this.wing(1)];
    // Seen from behind, the body hides the head and the roots of both wings.
    const head = () => drawHead(c, new Camera({ ...pose, roll: pose.roll * 0.2 }), pose.time, pose.wind);
    const fromBehind = pose.yaw < -1.2;
    if (fromBehind) head();
    far.draw();
    if (fromBehind) near.draw();
    else this.drawTail();
    this.drawFoot(-15, -9, plumage.creamShade);
    this.drawFoot(15, 0, plumage.cream);
    this.drawBody();
    this.drawThigh();
    if (!fromBehind) {
      this.drawShadow(near.outlines);
      near.draw();
    }
    // The shoulder's feathers lift a little as the wing goes up.
    const lift = Math.max(0, Math.cos(TURN * pose.beat));
    for (const [x, length, angle, width, color, height] of shoulderFeathers) {
      const above = height + lift * (angle > 0.5 ? 3 : 1);
      if (fromBehind) this.drawTile(x, length, -angle, width, color, above);
      this.drawTile(x, length, angle, width, color, above);
    }
    // The head stays level while the body rolls.
    if (fromBehind) this.drawTail();
    else head();
    // As the view comes around, the head sinks behind the shoulders instead of vanishing.
    const left = fromBehind && pose.pitch > 0.35 ? eased(-1.5, -1.2, pose.yaw) : 0;
    if (!left) return;
    c.save();
    c.globalAlpha *= left;
    head();
    c.restore();
  }

  private see(spots: Spot[]): Seen[] {
    return spots.map((spot) => this.camera.see(spot));
  }

  private outline(points: Seen[], width: number) {
    paintEdge(this.c, points, width * points[0][2], plumage.black);
  }

  /** A feather. `place` turns a point of its shape into a spot. One half of it catches the light, and the other doesn't. */
  private drawFeather(place: (along: number, across: number) => Spot, shape: FeatherShape, color: string, light: number, edge: number, flipped = false) {
    this.outline(this.see(shape.whole.map(([along, across]) => place(along, across))), edge);
    const { middle } = shape;
    const points = this.see(middle.map(([along, across]) => place(along, across)));
    const lit = tone(color, light);
    paint(this.c, points, flipped ? shaded(lit) : lit);
    const tip = middle.reduce((best, [along], i) => (along > middle[best][0] ? i : best), 0);
    const shaft = this.see([place(middle[0][0], 0), place(0.45, 0), place(middle[tip][0], middle[tip][1])]);
    paint(this.c, [...shaft, ...points.slice(tip + 1)], flipped ? lit : shaded(lit));
  }

  private bodyOutlines(points: number, height: number) {
    const seen = rings.map(([x]) => this.see(Array.from({ length: points }, (_, i) => onBody(x, (i / points) * TURN, height))));
    return seen.slice(1).map((ring, i) => ({ outline: hull([...seen[i], ...ring]), scale: ring[0][2] }));
  }

  private drawBody() {
    for (const { outline, scale } of this.bodyOutlines(18, -1)) paintEdge(this.c, outline, CONTOUR * scale, plumage.black);
    for (const [x, length, count, turned, color] of bodyRows) {
      const step = TURN / count;
      Array.from({ length: count }, (_, i) => {
        const angle = (i + turned) * step;
        const spot = x - length * 0.45;
        const facing = this.camera.faces(onBody(spot, angle), outOfBody(spot, angle));
        return { i, angle: angle > Math.PI ? angle - TURN : angle, facing };
      })
        .filter(({ facing }) => facing > -0.3)
        .sort((a, b) => a.facing - b.facing)
        .forEach(({ i, angle }) => {
          const loose = (i * 7 + x) % 5 < 1.2;
          this.drawTile(x, length * (1 + 0.08 * Math.sin(i * 2.4 + x)), angle, step * 0.58, color, 0, loose);
        });
    }
  }

  /** A feather that lies on the body. The wind gets under its tip, and runs along the body in waves. */
  private drawTile(x: number, length: number, angle: number, width: number, color: string, height: number, loose = false) {
    const { time, wind } = this.pose;
    const wave = Math.sin(time * 13 + x * 0.045 + angle * 2.3);
    const gust = Math.sin(time * 4.1 + x * 0.02 - angle * 3.1);
    const lift = wind * (loose ? 3.6 : 1) * (1.6 + 5.2 * Math.max(0, wave) * (0.35 + 0.65 * Math.max(0, gust)));
    const swing = wind * 0.05 * Math.sin(time * 11 + x * 0.07 + angle * 5);
    this.drawFeather(
      (along, across) =>
        onBody(
          x - along * length,
          angle + across * width * (1 - 0.25 * along) + swing * along ** 2,
          1 + height * (1 - along * 0.6) + along ** 2 * (2 + lift),
        ),
      coverFeather,
      color,
      this.camera.lit(outOfBody(x - length * 0.4, angle)),
      1.1,
      Math.sin(angle) > 0 && Math.cos(angle) < 0.2,
    );
  }

  /** The bones of one wing, from the shoulder to the tip. The hand follows the arm a little late. */
  private bones(side: number) {
    const { beat, power } = this.pose;
    const swing = (late: number) => Math.cos(TURN * (beat - late));
    const folded = 0.5 - 0.5 * Math.sin(TURN * (beat - 0.03));
    const arm = { lift: 0.22 + 0.7 * power * swing(0), sweep: mixed(0.16, 0.42, folded) };
    const hand = { lift: 0.16 + 0.92 * power * swing(0.11), sweep: mixed(0.62, 1.02, folded) };
    const twist = -0.34 * Math.sin(TURN * (beat - 0.05));
    const bend = Math.sin(TURN * (beat - 0.08));
    const count = 30;
    const joints: Joint[] = [];
    let spot = onBody(984, side * 0.95, -7);
    for (let i = 0; i <= count; i++) {
      const length = (i / count) * SPAN;
      const wrist = eased(ARM - 38, ARM + 40, length);
      const sweep = mixed(arm.sweep, hand.sweep, wrist);
      const lift = mixed(arm.lift, hand.lift, wrist) - 0.1 * bend * eased(130, 214, length);
      const along: Spot = [-Math.sin(sweep), -Math.cos(sweep) * Math.sin(lift), side * Math.cos(sweep) * Math.cos(lift)];
      const straight: Spot = [-1, 0, 0];
      const level = unit(plus(straight, along, -dot(straight, along)));
      const turn = twist * mixed(0.6, 1, wrist) + 0.06;
      const back = plus(times(level, Math.cos(turn)), times(cross(along, level), side), Math.sin(turn));
      joints.push({ spot, along, back, up: times(cross(along, back), side) });
      spot = plus(spot, along, SPAN / count);
    }
    const at = (length: number): Joint => {
      const place = Math.max(0, Math.min(count - 1e-6, (length / SPAN) * count));
      const i = Math.floor(place);
      const [a, b, t] = [joints[i], joints[i + 1], place - i];
      // Past either end, the wing goes on straight.
      const extra = length > SPAN ? length - SPAN : Math.min(0, length);
      const along = unit(between(a.along, b.along, t));
      return {
        spot: plus(between(a.spot, b.spot, t), along, extra),
        along,
        back: unit(between(a.back, b.back, t)),
        up: unit(between(a.up, b.up, t)),
      };
    };
    return { at, bend };
  }

  private wing(side: number) {
    const { c, camera, pose } = this;
    const { at, bend } = this.bones(side);
    const feathers = quills.map(([place, angle, length, width], i) => {
      const joint = at(place);
      const { along, back, up } = joint;
      const outward = plus(times(along, Math.cos(angle)), back, Math.sin(angle));
      const across = plus(times(along, -Math.sin(angle)), back, Math.cos(angle));
      const flutter = pose.wind * Math.sin(pose.time * 16 + i * 1.7 + side) * (i < 7 ? 3 : 4.2);
      const root = plus(joint.spot, back, 5);
      const shape = (length: number, width: number, height: number, curve: number) => (t: number, u: number) => {
        const flat = plus(plus(root, outward, t * length - 3), across, u * width + curve * t * t);
        return plus(flat, up, height * (1 - t * 0.7) + t * t * (bend * -9 + flutter) * (length / 90));
      };
      const above = camera.faces(plus(joint.spot, outward, length * 0.4), up) >= 0;
      return { shape, length, width, above, light: above ? camera.lit(up) : 0.28 - camera.lit(up) };
    });

    const fromAbove = feathers.filter(({ above }) => above).length * 2 >= feathers.length;
    const front: Spot[] = [];
    const rear: Spot[] = [];
    for (let length = -6; length <= SPAN + 34; length += 8) {
      const { spot, back } = at(length);
      const half = mixed(9, 1.2, Math.max(0, length / (SPAN + 34)) ** 1.3);
      front.push(plus(spot, back, -half));
      rear.push(plus(spot, back, half * 0.9));
    }
    const rod = this.see([...front, ...rear.reverse()]);
    const outlines = [
      ...feathers.map(({ shape, length, width }) => {
        const place = shape(length, width, 0, 8);
        return this.see(flightFeather.whole.map(([along, across]) => place(along, across)));
      }),
      rod,
    ];

    const draw = () => {
      for (const outline of outlines) this.outline(outline, CONTOUR);
      const ordered = fromAbove ? feathers : [...feathers].reverse();
      for (const layer of wingLayers) {
        for (const { shape, length, width, above, light } of ordered) {
          const place = shape(length * layer.length, width * layer.width, above ? layer.height : -layer.height, layer.bend);
          this.drawFeather(place, layer.shape, above ? layer.above : layer.below, light, layer.edge, !above);
        }
      }
      // The rounded front edge: black, with a stripe that catches the light
      this.outline(rod, 0.6);
      const [upper, lower]: Spot[][] = [[], []];
      for (let length = 0; length <= SPAN + 10; length += 8) {
        const { spot, back, up } = at(length);
        const half = mixed(7, 1, (length / (SPAN + 10)) ** 1.2);
        const surface = plus(spot, up, fromAbove ? half * 0.6 : half * -0.6);
        upper.push(plus(surface, back, half * -0.62));
        lower.push(plus(surface, back, half * 0.34));
      }
      paint(c, this.see([...upper, ...lower.reverse()]), tone(fromAbove ? "#5fa9c6" : "#a9d5e1", feathers[4].light));
    };
    return { outlines, draw };
  }

  /** The near wing throws a flat shadow on the flank. */
  private drawShadow(wing: Seen[][]) {
    const { c, pose } = this;
    const add = (points: number[][]) => {
      points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
    };
    c.save();
    c.beginPath();
    for (const { outline } of this.bodyOutlines(14, 0)) add(outline);
    c.clip();
    c.translate(-7 * pose.zoom, 15 * pose.zoom);
    c.beginPath();
    wing.forEach(add);
    c.fillStyle = "rgba(27, 33, 74, 0.42)";
    c.fill();
    c.restore();
  }

  private drawTail() {
    const { tail, time, wind } = this.pose;
    const [sin, cos] = [Math.sin(0.62), Math.cos(0.62)];
    const lengths = [118, 152, 128, 122, 156, 136];
    const feathers = [-0.46, -0.3, -0.12, 0.1, 0.28, 0.46].map((spread, i) => {
      const angle = spread * 0.8 + tail * 0.5;
      const outward: Spot = [-Math.cos(angle), sin * Math.sin(angle) + 0.075 + tail * 0.4, cos * Math.sin(angle)];
      const across = unit([Math.sin(angle), sin * Math.cos(angle), cos * Math.cos(angle)]);
      const flutter = wind * 2.6 * Math.sin(time * 15 + i * 1.3);
      return (t: number, u: number): Spot => {
        const [x, y, z] = plus(plus([742, 303, 0], outward, t * lengths[i]), across, u * 8.4 + spread * 18 * t);
        return [x, y + t * t * flutter, z];
      };
    });
    for (const place of feathers) this.outline(this.see(flightFeather.whole.map(([along, across]) => place(along, across))), CONTOUR);
    feathers.forEach((place, i) => this.drawFeather(place, flightFeather, i % 2 ? "#3f8db2" : "#357a9f", 0.2, 0.9));
  }

  /** The feet are tucked up near the tail. */
  private drawFoot(out: number, ahead: number, color: string) {
    const { time, wind } = this.pose;
    const place = ([x, y]: number[]): Spot => [
      x + ahead,
      y + 1.2 * wind * Math.sin(time * 6 + x * 0.05),
      out * (1 - 0.3 * Math.max(0, Math.min(1, (800 - x) / 70))),
    ];
    this.outline(this.see(footShape.map(place)), 0.6);
    for (const claw of claws) paint(this.c, this.see(claw.map(place)), color);
  }

  private drawThigh() {
    const { time, wind } = this.pose;
    for (const [x, y, length, drop, color] of [[858, 322, 66, 0.1, "#2f6f9b"], [872, 316, 74, 0.02, "#3f8db2"]] as const) {
      const flutter = wind * 3 * Math.sin(time * 12 + x);
      this.drawFeather(
        (t, u) => [x - t * length, y + t * length * drop + u * 9 + t * t * flutter + 3, 20 - t * 4],
        coverFeather,
        color,
        -0.1,
        1.4,
      );
    }
  }
}

/** Draws the falcon around the canvas's origin. */
export function drawFalcon(c: Canvas, pose: Pose) {
  new Falcon(c, pose).draw();
}
