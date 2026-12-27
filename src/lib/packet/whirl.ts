import type { Canvas } from "@/lib/river/shapes";

/* A slow whirlwind of flowers that turns the sign of the Sponsor us page into the sponsorship packet. Everything depends
   only on `t`, a moment in the story, so turning back halfway plays it backwards. */

export type Box = { x: number; y: number; w: number; h: number };
/** Where a flower stays when the others are gone. `size` counts in flowers. */
export type RestingPlace = { x: number; y: number; size: number };
/** One of the pages in the fan, from where the first one lies */
export type PagePlace = { x: number; y: number; turn: number };

/** The story in seconds: the sign turns around between `TURN[0]` and `TURN[1]`, and halfway it becomes the packet. */
const TURN = [1, 1.95] as const;
export const END = 3.1;

const ROUND_TRIP = Math.PI * 2;
const STREAMS = 3;
/** How fast every flower goes around, in radians a second */
const SPEED = 3.1;
/** How many seconds a flower takes from the ground to above the board */
const CLIMB = 2.3;
/** How many seconds a flower that stays takes to come to rest */
const LANDING = 1.1;
/** How much of the circles shows, as if seen from a little above */
const TILT = 0.25;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** How far `t` is into a part of the story, from 0 to 1 */
const part = (t: number, from: number, long: number) => clamp((t - from) / long);
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const smooth = (u: number) => u * u * (3 - 2 * u);
/** Starts and stops even more softly */
const gentle = (u: number) => u * u * u * (u * (6 * u - 15) + 10);

/** Chance that falls the same way every time */
function makeDice(seed: number) {
  let n = seed;
  return (from: number, to: number) => {
    n = (n * 16807) % 2147483647;
    return mix(from, to, (n - 1) / 2147483646);
  };
}

/** Light and shade of the flowers, as on the shore */
const COLORS = [
  ["#8ea6ee", "#6d84d8"],
  ["#a9b8f3", "#8296e0"],
  ["#c5b4e6", "#a692d2"],
  ["#e6c6dc", "#cda3c6"],
] as const;
const STAMP = 96;

function makeStamp(draw: (c: Canvas) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = STAMP;
  const c = canvas.getContext("2d")!;
  c.translate(STAMP / 2, STAMP / 2);
  draw(c);
  return canvas;
}

function oval(c: Canvas, x: number, y: number, rx: number, ry: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, ROUND_TRIP);
  c.fill();
}

/** Five round petals around a pale heart */
const drawFlower = ([light, shade]: readonly [string, string]) =>
  makeStamp((c) => {
    const s = STAMP * 0.45;
    const five = (out: number, rx: number, ry: number, color: (petal: number) => string, turn = 0) => {
      for (let i = 0; i < 5; i++) {
        c.save();
        c.rotate((i / 5) * ROUND_TRIP - Math.PI / 2 + turn);
        oval(c, s * out, 0, s * rx, s * ry, color(i));
        c.restore();
      }
    };
    five(0.54, 0.46, 0.43, (i) => (i === 1 || i === 2 ? shade : light));
    five(0.3, 0.27, 0.17, () => "#eef2ff");
    oval(c, 0, 0, s * 0.2, s * 0.2, "#fffaf0");
    five(0.25, 0.045, 0.045, () => "#262c66", Math.PI / 5);
  });

const drawPetal = ([light, shade]: readonly [string, string]) =>
  makeStamp((c) => {
    oval(c, 0, 0, 40, 24, light);
    oval(c, 8, 8, 28, 13, shade);
  });

type Flower = {
  stamp: HTMLCanvasElement;
  /** Its place on the circle when it sets off */
  angle: number;
  /** Its distance from the middle, compared to the board's edge */
  reach: number;
  lift: number;
  start: number;
  /** When it begins to drift away */
  leave: number;
  size: number;
  turn: number;
  spin: number;
  tumble: number;
  phase: number;
  drift: number;
  stay?: { y: number; angle: number; size: number; from: number };
};

type WhirlOptions = {
  board: Box;
  /** The height from which the flowers rise */
  floor: number;
  /** The width of a flower */
  size: number;
  count: number;
  resting: RestingPlace[];
};

/**
 * The flowers rise from the ground in three streams, one behind the other, and wind around the board, in front of it and
 * behind it. Once the packet shows, the streams widen and drift away, and a few flowers stay on it.
 */
export class Whirl {
  private readonly flowers: Flower[] = [];
  private readonly middle: number;
  /** Heights count from 0 at the bottom of the board to 1 at its top. This is the ground. */
  private readonly ground: number;

  constructor(private readonly options: WhirlOptions) {
    const { board, floor, size, count, resting } = options;
    this.middle = board.x + board.w / 2;
    this.ground = (this.yAt(0) - floor) / (this.yAt(0) - this.yAt(1));

    const roll = makeDice(23);
    const blossoms = COLORS.map(drawFlower);
    const petals = COLORS.map(drawPetal);
    const make = (i: number, of: number, petal = false): Flower => {
      const loose = petal ? 1.8 : 1;
      return {
        stamp: (petal ? petals : blossoms)[Math.floor(roll(0, COLORS.length))],
        angle: ((i % STREAMS) / STREAMS) * ROUND_TRIP + roll(-0.16, 0.16) * loose,
        reach: roll(1.1, 1.2),
        lift: roll(-0.33, 0.33) * size * loose,
        start: (0.85 * (i + roll(0, 1))) / of,
        leave: 1.7 + roll(0, 0.3),
        size: size * (petal ? roll(0.3, 0.6) : roll(0, 1) < 0.2 ? roll(1.25, 1.6) : roll(0.65, 1.1)),
        turn: roll(0, ROUND_TRIP),
        spin: roll(0.3, 1) * (roll(0, 1) < 0.5 ? -1 : 1),
        tumble: roll(0.9, 2),
        phase: roll(0, ROUND_TRIP),
        drift: roll(0.35, 0.75),
      };
    };

    for (let i = 0; i < count; i++) this.flowers.push(make(i, count));
    const loosePetals = Math.round(count * 0.7);
    for (let i = 0; i < loosePetals; i++) this.flowers.push(make(i, loosePetals, true));

    resting.forEach((place, i) => {
      const flower = make(i, resting.length);
      const from = 1.65 + roll(0, 0.3);
      const reach = 1.15;
      // It slows down on its way around the front and comes to rest exactly in its place.
      const across = (place.x - this.middle) / ((board.w / 2) * reach);
      const last = Math.acos(Math.max(-1, Math.min(1, across)));
      this.flowers.push({
        ...flower,
        stamp: blossoms[roll(0, 1) < 0.7 ? 0 : 1],
        reach,
        angle: last - (SPEED * LANDING) / 2 - SPEED * (from - flower.start),
        stay: { y: place.y, angle: last, size: size * place.size, from },
      });
    });
  }

  /** Draws what is behind the board on `behind` and what is in front of it on `ahead`. `now` is for the resting flowers. */
  draw(behind: Canvas, ahead: Canvas, t: number, now: number) {
    const shown = this.flowers.map((flower) => ({ stamp: flower.stamp, ...this.place(flower, t, now) }));
    shown.sort((a, b) => a.depth - b.depth);
    for (const { stamp, x, y, size, turn, flat, depth } of shown) {
      if (size < 1) continue;
      const c = depth > 0 ? ahead : behind;
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      c.scale(flat, 1);
      c.drawImage(stamp, -size / 2, -size / 2, size, size);
      c.restore();
    }
  }

  private yAt(height: number) {
    const { board } = this.options;
    return board.y + board.h * (1.08 - 1.16 * height);
  }

  private place(f: Flower, t: number, now: number) {
    const { board } = this.options;
    const age = Math.max(0, t - f.start);
    const landed = f.stay ? part(t, f.stay.from, LANDING) : 0;
    const height = mix(this.ground, 1.12, 1 - (1 - clamp(age / CLIMB)) ** 2);
    const angle =
      f.stay && landed ? f.stay.angle - ((SPEED * LANDING) / 2) * (1 - landed) ** 2 : f.angle + SPEED * age;
    /** From -1 at the back to 1 at the front */
    const depth = Math.sin(angle);
    const gone = f.stay ? 0 : Math.max(0, t - f.leave);
    // Narrow near the ground, a bit wider than the board beside it, and wider and wider when it leaves
    const reach =
      (board.w / 2) * f.reach * mix(0.45, 1, smooth(clamp(1 + height / 0.8))) * (1 + f.drift * gone * gone);

    const x = this.middle + reach * Math.cos(angle);
    let y = this.yAt(height) + f.lift + 7 * Math.sin(1.7 * age + f.phase) + reach * TILT * depth + 45 * gone * gone;
    let size = f.size * (1 + 0.28 * depth) * smooth(part(age, 0, 0.45)) * (1 - smooth(part(gone, 0.3, 0.8)));
    let turn = f.turn + f.spin * age;
    let flat = 0.74 + 0.26 * Math.cos(age * f.tumble + f.phase);
    if (f.stay) {
      const u = gentle(landed);
      y = mix(y, f.stay.y, u);
      size = mix(size, f.stay.size, u);
      flat = mix(flat, 1, u);
      turn = mix(turn, f.turn + 0.09 * Math.sin(now * 1.3 + f.phase), u);
    }
    return { x, y, size, turn, flat, depth };
  }
}

/** The board turns with the flowers. Up to halfway it is the sign, and from there on the packet. */
export function turnBoard(t: number) {
  const u = smooth(part(t, TURN[0], TURN[1] - TURN[0]));
  const lift = Math.sin(Math.PI * u) ** 2;
  const packet = u >= 0.5;
  const angle = 180 * u - (packet ? 180 : 0);
  return {
    packet,
    transform:
      u === 0
        ? ""
        : `perspective(1500px) translateY(${-8 * lift}px) rotateY(${angle}deg) scale(${1 + 0.03 * lift})`,
  };
}

/** The pages lie in a pile that opens into a fan. */
export function openPages(t: number, places: PagePlace[]) {
  const middle = places[places.length - 1].x / 2;
  return places.map(({ x, y, turn }, i) => {
    const open = gentle(part(t, 1.55 + (places.length - 1 - i) * 0.07, 1.1));
    return `translate(${mix(middle, x, open)}px, ${y * open}px) rotate(${turn * open}deg)`;
  });
}
