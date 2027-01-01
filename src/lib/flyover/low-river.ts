import { Dice, eased, mixed } from "@/lib/falcon/ink";
import { bank, water } from "@/lib/river/colors";
import { clamp01, fill, fillEllipse, type Canvas, type Point } from "@/lib/river/shapes";
import { BURST, camera, grazes, low, shiver } from "./route";
import { crown, drawTree, type Tree } from "./vista";

/** The water when the light catches it */
const BRIGHT = "#f1f9fb";
/** How far the camera sees, and how strongly things shrink with distance */
const FAR = 170;
const LENS = 900;

/** How far a river bank is from the middle, at a distance along the river */
const banks = {
  left: (z: number) => -25 + 8 * Math.sin(z * 0.16 + 0.4) + 3.5 * Math.sin(z * 0.37),
  right: (z: number) => 25 + 8 * Math.sin(z * 0.14 + 2.4) + 3 * Math.sin(z * 0.33 + 1),
};

const dice = new Dice(31);
const streaks = Array.from({ length: 90 }, () => ({
  x: dice.roll(-35, 35),
  z: dice.roll(0, 120),
  long: dice.roll(0.5, 1.5),
  half: dice.roll(0.05, 0.15),
}));
const trees = Array.from({ length: 54 }, (_, i) => ({
  side: i % 2 ? ("left" as const) : ("right" as const),
  away: dice.roll(4, 34),
  z: dice.roll(0, FAR),
  size: dice.roll(4.5, 8.5),
  pine: dice.roll() < 0.34,
  tint: dice.roll(),
  shape: crown(5 + Math.floor(dice.roll(0, 3)), dice.roll(0, 6)),
}));
const drops = Array.from({ length: 60 }, () => ({ when: dice.roll(), aside: dice.roll(), up: dice.roll(), size: dice.roll() }));

/** The feather that hangs lowest, and how far the wings reach to both sides */
export type Reach = { x: number; y: number; left: number; right: number };

/** The camera at one moment of the flight. It rides backward ahead of the hawk, so the river runs away from it. */
class Eye {
  private readonly sin: number;
  private readonly cos: number;
  private readonly height: number;
  readonly travel: number;
  readonly horizon: number;

  constructor(at: number) {
    const tilt = camera.tilt(at);
    this.sin = Math.sin(tilt);
    this.cos = Math.cos(tilt);
    this.height = camera.height(at);
    this.travel = camera.travel(at);
    this.horizon = -LENS * Math.tan(tilt);
  }

  /** How upright things look: 1 from the side, and 0 from above */
  get upright() {
    return this.cos;
  }

  /** Pixels in one unit at a distance on the water */
  scale(z: number) {
    return LENS / Math.max(0.7, this.height * this.sin + z * this.cos);
  }

  /** Where a spot on the water shows up. Spots behind the camera don't. */
  see(x: number, z: number): Point | null {
    const depth = this.height * this.sin + z * this.cos;
    if (depth < 0.7) return null;
    return [(LENS * x) / depth, (LENS * (this.height * this.cos - z * this.sin)) / depth];
  }

  /** The spot on the water that shows up here */
  find([x, y]: Point): Point {
    const slope = -y / LENS;
    const z = (this.height * (this.cos + slope * this.sin)) / (this.sin - slope * this.cos);
    return [(x * (this.height * this.sin + z * this.cos)) / LENS, z];
  }
}

/** The river from just over the water, where the hawk's wings cut into it. It is drawn around the middle of the window. */
export class LowRiver {
  /** The marks that both wings leave: spots on the water, and when the wing was there */
  private readonly wakes: { x: number; z: number; at: number }[][];
  /** Where the burst leaves the picture */
  private readonly corner: Point;

  constructor(
    /** Half the size of the window */
    private readonly half: { width: number; height: number },
    private readonly reach: (at: number) => Reach,
  ) {
    this.corner = [half.width * 1.08, half.height * 1.45];
    this.wakes = grazes.map(([from, to]) => {
      const steps = Math.round((to - from) * 60);
      return Array.from({ length: steps + 1 }, (_, i) => {
        const at = mixed(from, to, i / steps);
        const { x, y } = reach(at);
        const eye = new Eye(at);
        const [wx, wz] = eye.find([x, y]);
        return { x: wx, z: wz - eye.travel, at };
      });
    });
  }

  /** Everything behind the hawk. `room` is how much more than the window it covers on each side. */
  draw(c: Canvas, at: number, room: { left: number; right: number; high: number }) {
    const eye = new Eye(at);
    const { width, height } = this.half;
    const [left, right, top, bottom] = [-width - room.left, width + room.right, -height - room.high, height + room.high];
    c.fillStyle = water.mid;
    c.fillRect(left, top, right - left, bottom - top);
    this.drawSky(c, eye, left, right, top);
    this.drawBed(c, eye);
    this.drawStreaks(c, eye, at);
    this.drawBanks(c, eye, bottom);
    this.drawTrees(c, eye);
    for (const wake of this.wakes) this.drawWake(c, eye, wake, at);
    this.drawShadow(c, at);
    this.drawTear(c, eye, at);
  }

  private drawSky(c: Canvas, eye: Eye, left: number, right: number, top: number) {
    const { horizon } = eye;
    if (horizon < top) return;
    c.fillStyle = "#9ba0cc";
    c.fillRect(left, top, right - left, horizon - top + 2);
    const band = (color: string, up: number, wave: number, length: number, phase: number) => {
      const edge: Point[] = [];
      for (let x = left; x < right + 40; x += 40) edge.push([x, horizon - up - wave * Math.sin(x / length + phase)]);
      fill(c, [...edge, [right + 40, horizon + 4], [left, horizon + 4]], color);
    };
    band("#bda6c9", 200, 12, 210, 0.4);
    band("#dcafbd", 128, 10, 170, 2);
    band("#f0c3ae", 74, 7, 190, 4);
    for (const [radius, color] of [[92, "rgba(255, 228, 184, 0.28)"], [62, "rgba(255, 228, 184, 0.45)"], [38, "#ffe9c2"]] as const) {
      fillEllipse(c, -300, horizon - 66, radius, radius, color);
    }
    const ridge: Point[] = [];
    for (let x = left - 20, i = 0; x < right + 60; x += 34 + 16 * Math.sin(i * 2.3), i++) {
      ridge.push([x, horizon - (i % 2 ? 34 + 12 * Math.sin(i * 1.7) : 14)]);
    }
    fill(c, [[left - 20, horizon + 4], ...ridge, [right + 60, horizon + 4]], "#b9a6c9");
    for (const [x, tall] of [[-470, 84], [-190, 74], [-390, 118], [-245, 104]] as const) {
      const peak: Point = [x, horizon - tall];
      fill(c, [peak, [x + tall * 0.86, horizon], [x - tall * 0.86, horizon]], "#8f82b6");
      fill(c, [peak, [x + tall * 0.14, horizon], [x - tall * 0.86, horizon]], "#c39ab3");
      fill(c, [peak, [x + tall * 0.29, horizon - tall * 0.66], [x + tall * 0.05, horizon - tall * 0.74], [x - tall * 0.14, horizon - tall * 0.6], [x - tall * 0.3, horizon - tall * 0.65]], "#fdeadb");
    }
    band("#d6c7a2", 5, 3, 120, 1);
    // The land where the river comes from
    const shore = eye.see(0, FAR)![1] + 2;
    fill(c, [[left, horizon + 2], [right, horizon + 2], [right, shore], [left, shore]], "#9fb097");
  }

  /** Deep water in the middle of the river, and pale water along its banks */
  private drawBed(c: Canvas, eye: Eye) {
    const strip = (from: (z: number) => number, to: (z: number) => number, color: string) => {
      const [near, far]: Point[][] = [[], []];
      for (let z = -60; z <= FAR; z += z < 30 ? 1 : 3) {
        const [a, b] = [eye.see(from(z - eye.travel), z), eye.see(to(z - eye.travel), z)];
        if (!a || !b) continue;
        near.push(a);
        far.push(b);
      }
      if (near.length > 1) fill(c, [...near, ...far.reverse()], color);
    };
    const { left, right } = banks;
    strip((z) => left(z) - 1, (z) => left(z) * 0.86 + 1.4 * Math.sin(z * 0.3), water.pale);
    strip((z) => right(z) * 0.88 + 1.2 * Math.sin(z * 0.26 + 2), (z) => right(z) + 1, water.pale);
    strip((z) => left(z) * 0.5 + 2.2 * Math.sin(z * 0.21), (z) => right(z) * 0.52 + 2.4 * Math.sin(z * 0.18 + 1), water.deep);
  }

  /** Light on the water. The faster the camera goes, the longer it gets. */
  private drawStreaks(c: Canvas, eye: Eye, at: number) {
    const speed = (camera.travel(at + 0.02) - camera.travel(at - 0.02)) / 0.04;
    c.beginPath();
    for (const { x, z, long, half } of streaks) {
      const from = ((z + eye.travel) % 120) + 1.2;
      const [a, b, end] = [eye.see(x - half, from), eye.see(x + half, from), eye.see(x, from + 0.4 + speed * 0.085 * long)];
      if (!a || !b || !end) continue;
      c.moveTo(...a);
      c.lineTo(...b);
      c.lineTo(...end);
      c.closePath();
    }
    c.fillStyle = water.foam;
    c.globalAlpha = 0.8;
    c.fill();
    c.globalAlpha = 1;
  }

  private drawBanks(c: Canvas, eye: Eye, bottom: number) {
    for (const side of [-1, 1] as const) {
      const edge = side < 0 ? banks.left : banks.right;
      const ground = (inland: number, color: string) => {
        const line: Point[] = [];
        for (let z = -60; z <= FAR; z += z < 30 ? 0.5 : 2) {
          const spot = eye.see(edge(z - eye.travel) + side * (inland + (inland > 3 ? 2 * Math.sin((z - eye.travel) * 0.23 + inland) : 0)), z);
          if (spot) line.push(spot);
        }
        const far = eye.see(side * 900, FAR)!;
        fill(c, [...line, far, [side * 6000, Math.max(line[0][1], bottom)]], color);
      };
      ground(-0.7, water.foam);
      ground(0, bank.shade);
      ground(0.5, bank.lit);
      ground(2.4, "#85a192");
      ground(11, "#628d8c");
    }
  }

  private drawTrees(c: Canvas, eye: Eye) {
    const { width } = this.half;
    const standing = trees.map((tree) => ({ ...tree, z: (tree.z + eye.travel) % FAR })).sort((a, b) => b.z - a.z);
    for (const { side, away, z, size, ...look } of standing) {
      const spot = eye.see(banks[side](z - eye.travel) + (side === "left" ? -away : away), z);
      const tall = size * eye.scale(z);
      if (!spot || Math.abs(spot[0]) > width + 500 + tall || tall > 900) continue;
      const tree: Tree = { ...look, x: 0, y: 0, size: tall };
      c.save();
      c.translate(...spot);
      c.scale(1, Math.max(0.4, eye.upright));
      drawTree(c, tree, clamp01(1 - z / 110));
      c.restore();
    }
  }

  /** The cut that a wing tip leaves in the water. The river carries it away. */
  private drawWake(c: Canvas, eye: Eye, wake: (typeof this.wakes)[number], at: number) {
    const last = wake[wake.length - 1].at;
    const shown = 1 - eased(last + 0.25, last + 0.7, at);
    if (at < wake[0].at || shown <= 0) return;
    const [near, far]: Point[][] = [[], []];
    for (const spot of wake) {
      if (spot.at > at) break;
      const age = at - spot.at;
      const wide = (0.16 + 2.6 * age) * (1 - 0.6 * eased(0.35, 0.9, age));
      const [a, b] = [eye.see(spot.x - wide, spot.z + eye.travel), eye.see(spot.x + wide, spot.z + eye.travel)];
      if (!a || !b) continue;
      near.push(a);
      far.push(b);
    }
    if (near.length < 2) return;
    c.globalAlpha = shown;
    fill(c, [...near, ...far.reverse()], BRIGHT);
    c.globalAlpha = 1;
  }

  private drawShadow(c: Canvas, at: number) {
    const shown = eased(0.2, 0.4, at) * (1 - eased(BURST - 0.05, BURST + 0.05, at));
    if (!shown) return;
    const { left, right, y } = this.reach(at);
    const size = low.size(at);
    fillEllipse(c, (left + right) / 2, y + size * (8 + 42 * low.height(at)), (right - left) * 0.4, Math.max(2, size * 30), `rgba(34, 38, 92, ${0.34 * shown})`);
  }

  /** Water that a wing throws up behind it, and flings off when it leaves */
  drawSpray(c: Canvas, at: number) {
    grazes.forEach(([from, to], graze) => {
      if (at < from || at > to + 0.6) return;
      const way = graze ? -1 : 1;
      const big = graze ? 1 : 1.25;
      if (at <= to) {
        const { x, y } = this.reach(at);
        const size = low.size(at) * big;
        const grown = eased(from, from + 0.05, at) * (1 - 0.3 * eased(to - 0.05, to, at));
        const flicker = Math.floor(at * 30) * 7;
        for (let i = 0; i < 7; i++) {
          const { up, aside } = drops[(flicker + i) % drops.length];
          const tall = (150 + 260 * up) * size * grown * (1 - i * 0.09);
          const root = x + way * (i * 34 - 10) * size;
          const lean = way * (120 + 150 * aside) * size;
          c.beginPath();
          c.moveTo(root - 34 * size, y + 8 * size);
          c.quadraticCurveTo(root + lean * 0.2, y - tall * 0.45, root + lean, y - tall);
          c.quadraticCurveTo(root + lean * 0.55, y - tall * 0.3, root + 40 * size, y + 8 * size);
          c.fillStyle = i % 3 === 1 ? water.pale : BRIGHT;
          c.fill();
        }
      }
      c.fillStyle = BRIGHT;
      drops.slice(0, 46).forEach(({ when, aside, up, size: round }, i) => {
        const flung = i >= 26;
        const born = from + (to - from) * (flung ? 1 - 0.12 * when : when);
        const age = at - born;
        if (age < 0 || age > 0.55) return;
        const start = this.reach(born);
        const size = low.size(born) * big;
        const speed = way * (flung ? -200 - 1700 * aside : 200 + 1300 * aside) * size;
        const rise = -(900 + 1500 * up) * size;
        const y = start.y + rise * age + 2600 * size * age ** 2;
        const radius = (7 + (flung ? 13 : 19) * round) * size * (1 - age / 0.6);
        if (y > start.y + 30 || radius < 0.4) return;
        c.beginPath();
        c.ellipse(start.x + speed * age, y, radius * 1.7, radius, Math.atan2(rise + 5200 * size * age, speed), 0, Math.PI * 2);
        c.fill();
      });
    });
  }

  /** The burst tears the river open along its path, from far away to the bottom right corner. */
  private drawTear(c: Canvas, eye: Eye, at: number) {
    const age = at - BURST - 0.02;
    if (age < 0) return;
    const start: Point = [15, Math.max(eye.horizon + 14, 40)];
    const come = eased(0, 0.12, age);
    const shown = 1 - eased(0.5, 0.85, age);
    if (shown <= 0) return;
    const on = (part: number): Point => [mixed(start[0], this.corner[0], part), mixed(start[1], this.corner[1], part)];
    const strip = (wide: (part: number) => number, slant: number, color: string) => {
      const [near, far]: Point[][] = [[], []];
      for (let i = 0; i <= 44; i++) {
        const part = ((i / 44) * come) ** 2;
        const [x, y] = on(part);
        const half = wide(part);
        // The edges break into waves as the water closes again.
        const wave = half * 0.3 * eased(0.1, 0.5, age);
        const [a, b] = [half + wave * Math.sin(i * 0.8 + age * 5), half + wave * Math.sin(i * 0.65 + 2 - age * 4)];
        near.push([x - a, y + a * slant]);
        far.push([x + b, y - b * slant]);
      }
      fill(c, [...near, ...far.reverse()], color);
    };
    const wide = (part: number) => 3 + 190 * part;
    c.globalAlpha = shown;
    strip((part) => wide(part) * (0.5 + 1.1 * eased(0, 0.5, age)), 0.12, BRIGHT);
    strip((part) => wide(part) * (0.42 * eased(0.04, 0.4, age) + 0.9 * eased(0.35, 0.8, age)), 0, water.deep);
    c.globalAlpha = 1;

    // Walls of water on both sides, up and back down
    for (let i = 0; i < 20; i++) {
      const place = (i + 0.5) / 20;
      const part = place ** 2;
      const old = age - 0.1 * place;
      const { up, aside } = drops[i];
      const size = 0.05 + part * 1.15;
      const tall = (250 + 260 * up) * size * 8 * old * (1 - old / 0.5);
      if (old < 0 || tall <= 1) continue;
      const side = i % 2 ? 1 : -1;
      const [mx, y] = on(part);
      const x = mx + side * wide(part) * (0.6 + old);
      c.beginPath();
      c.moveTo(x - 110 * size, y + 14 * size);
      c.bezierCurveTo(x - 60 * size, y - tall * 0.7, x + side * 60 * size, y - tall * 1.05, x + side * (230 + 150 * aside) * size, y - tall * 0.85);
      c.bezierCurveTo(x + side * 150 * size, y - tall * 0.6, x + side * 110 * size, y - tall * 0.2, x + 120 * size, y + 14 * size);
      c.fillStyle = i % 4 === 1 ? water.pale : BRIGHT;
      c.fill();
    }
    c.fillStyle = BRIGHT;
    for (const { when, aside, up, size: round } of drops) {
      const part = when ** 2;
      const old = age - 0.1 * when;
      if (old < 0 || old > 0.95) continue;
      const size = 0.06 + part * 1.1;
      const [x, ground] = on(part);
      const y = ground - (900 + 900 * up) * size * old + 1500 * size * old ** 2;
      if (y > ground + 40) continue;
      const radius = (6 + 20 * round) * size * (1 - old);
      c.beginPath();
      c.arc(x + (aside - 0.5) * 1300 * size * old, y, radius, 0, Math.PI * 2);
      c.fill();
    }
  }
}

/** The camera leans into each turn a little late, shakes when a wing hits the water, and is knocked aside by the burst. */
export function sway(at: number) {
  const [[first], [second]] = grazes;
  return {
    x: shiver(at, first, 7, 75, 9) + shiver(at, second, 12, 75, 8) + shiver(at, BURST + 0.07, 34, 62, 6),
    y: shiver(at, first, 9, 66, 9) + shiver(at, second, 16, 66, 8) + shiver(at, BURST + 0.07, 42, 55, 6),
    roll:
      0.2 * low.roll(Math.max(0, at - 0.09)) * eased(0.28, 0.5, at) * (1 - eased(1.4, 1.6, at)) + shiver(at, BURST + 0.09, -0.13, 15, 4.2),
    closer:
      1.1 +
      0.1 * eased(1.6, 2, at) -
      0.1 * eased(BURST, BURST + 0.11, at) +
      0.05 * eased(0.95, 1.1, at) * (1 - eased(1.25, 1.45, at)),
  };
}

const lines = Array.from({ length: 54 }, () => ({ angle: dice.roll(0, Math.PI * 2), half: dice.roll(0.003, 0.013), from: dice.roll(), light: dice.roll(0.45, 1) }));

/** Lines that shoot away from the hawk as it bursts forward */
export function drawRush(c: Canvas, x: number, y: number, at: number, reach: number) {
  const strength = eased(BURST, BURST + 0.06, at) * (1 - eased(2.2, 2.36, at));
  if (!strength) return;
  for (const { angle, half, from, light } of lines) {
    const start = 90 + 260 * ((from + at * 5) % 1);
    const spot = (turn: number, far: number): Point => [x + Math.cos(angle + turn) * far, y + Math.sin(angle + turn) * far];
    c.globalAlpha = strength * light;
    fill(c, [spot(0, start), spot(-half, reach), spot(half, reach)], "#fff6e6");
  }
  c.globalAlpha = 1;
}

/** Colors that the camera sweeps past, from the sky down to the river */
const blur = ["#9ba0cc", "#bda6c9", "#dcafbd", "#f0c3ae", "#b9a6c9", "#d6c7a2", "#9fb097", "#85a192", "#628d8c", "#568cc8", "#365ca6", "#568cc8", "#557e8c", "#48708a"];
const smears = Array.from({ length: 40 }, () => ({ x: dice.roll(), y: dice.roll(), long: dice.roll(0.3, 0.75), thick: dice.roll(0.004, 0.014), light: dice.roll() < 0.5 }));

/** What a camera sees while it whips around */
export function drawBlur(c: Canvas, width: number, height: number, at: number, shown: number) {
  if (shown <= 0) return;
  c.save();
  c.globalAlpha = shown;
  blur.forEach((color, i) => {
    c.fillStyle = color;
    c.fillRect(0, (i / blur.length) * height - 1, width, height / blur.length + 2);
  });
  for (const { x, y, long, thick, light } of smears) {
    const from = ((((x - at * 7) % 1.8) + 1.8) % 1.8) - 0.6;
    c.fillStyle = light ? "rgba(255, 246, 230, 0.62)" : "rgba(38, 46, 104, 0.32)";
    c.fillRect(from * width, y * height, long * width, thick * height);
  }
  c.restore();
}
