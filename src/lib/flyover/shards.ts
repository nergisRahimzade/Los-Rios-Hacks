import { sun, water } from "@/lib/river/colors";
import { clamp01, easeOut, fill, smooth, type Canvas, type Point } from "@/lib/river/shapes";

/**
 * The long shapes around the hawk, each where the sketch has it. They fly ahead the way broken glass
 * follows a fist, and end in a circle, a triangle or a square.
 */
type Shard = {
  end: "circle" | "triangle" | "square";
  /** The middle of the outer end, and the thin end that points back at the hawk */
  from: Point;
  to: Point;
  /** Half the width of the outer end, and how much of it is left at the thin one */
  size: number;
  taper: number;
  color: keyof typeof tones;
  front?: boolean;
};

/** The shape at the end, then the sunny and the shaded half of the streak behind it */
const tones = {
  deep: [water.pale, water.mid, water.deep],
  pale: [water.foam, water.pale, water.mid],
  rust: ["#f7cfa2", "#d5805a", "#b56853"],
  orange: ["#f9d3a4", "#e99a68", "#cf7a52"],
  gold: [sun.shine, sun.gold, sun.shade],
} as const;

const shards: Shard[] = [
  // Above the head
  { end: "circle", from: [144, 112], to: [284, 134], size: 18, taper: 0.22, color: "deep" },
  { end: "square", from: [238, 84], to: [306, 104], size: 8, taper: 0.45, color: "gold" },
  { end: "circle", from: [306, 40], to: [392, 126], size: 21, taper: 0.2, color: "rust" },
  { end: "square", from: [398, 14], to: [418, 96], size: 18, taper: 0.28, color: "deep" },
  { end: "triangle", from: [214, 34], to: [268, 88], size: 17, taper: 0.25, color: "orange" },
  // Below the beak and breast
  { end: "triangle", from: [124, 356], to: [166, 312], size: 17, taper: 0.3, color: "orange" },
  { end: "circle", from: [72, 408], to: [152, 366], size: 18, taper: 0.2, color: "deep" },
  { end: "circle", from: [192, 382], to: [204, 372], size: 5, taper: 0.8, color: "gold" },
  { end: "square", from: [180, 486], to: [218, 398], size: 18, taper: 0.3, color: "rust", front: true },
  { end: "circle", from: [222, 530], to: [286, 432], size: 21, taper: 0.18, color: "deep", front: true },
  { end: "triangle", from: [306, 474], to: [322, 418], size: 17, taper: 0.45, color: "orange", front: true },
];

/** Where the hawk's breast is among the shapes, and their size next to the hawk */
const BREAST: Point = [390, 285];
const SCALE = 1.75;

/** `burst` runs from 0 to 1 as they shoot out, and `leave` from 0 to 1 as they fly on. */
export function drawShards(c: Canvas, layer: "back" | "front", burst: number, leave: number, time: number) {
  c.save();
  c.scale(SCALE, SCALE);
  c.translate(-BREAST[0], -BREAST[1]);
  shards.forEach(({ end, from, to, size, taper, color, front }, i) => {
    if (Boolean(front) !== (layer === "front")) return;
    const delay = ((i * 7) % 11) / 11;
    const out = easeOut(clamp01(burst * 1.5 - delay * 0.5));
    const gone = smooth(clamp01(leave * 1.4 - delay * 0.4));
    if (out <= 0 || gone >= 1) return;
    const full = Math.hypot(from[0] - to[0], from[1] - to[1]);
    const [ux, uy] = [(from[0] - to[0]) / full, (from[1] - to[1]) / full];
    // They start against the body, stretch out along their own line, and drift there.
    const slide = -120 * (1 - out) + gone * 620 + 4 * Math.sin(time * 0.9 + i * 1.7);
    const grow = (0.3 + 0.7 * out) * (1 - gone);
    const length = full * out * (1 - gone);
    const half = size * grow;
    const at = (along: number, across: number): Point => [
      from[0] + ux * (slide + along) - uy * across,
      from[1] + uy * (slide + along) + ux * across,
    ];
    const [mx, my] = at(0, 0);
    // Squares line up with the streak. Triangles always stand upright, so they read as triangles.
    const cap: Point[] = {
      circle: () => Array.from({ length: 28 }, (_, k) => at(Math.cos((k / 28) * Math.PI * 2) * half, Math.sin((k / 28) * Math.PI * 2) * half)),
      square: () => [at(half, -half), at(half, half), at(-half, half), at(-half, -half)],
      triangle: () => [-90, 30, 150].map((d): Point => [mx + Math.cos((d * Math.PI) / 180) * half * 1.4, my + Math.sin((d * Math.PI) / 180) * half * 1.4]),
    }[end]();
    const [face, lit, dim] = tones[color];
    // The streak joins the widest part of the shape to the thin end. The upper half faces the sun.
    const across = ([x, y]: Point) => (x - mx) * -uy + (y - my) * ux;
    const order = [...cap].sort((p, q) => across(p) - across(q));
    const [low, high] = [order[0], order[order.length - 1]];
    const middle = end === "triangle" ? order[1] : at(0, 0);
    const [lowEnd, highEnd] = [at(-length, -half * taper), at(-length, half * taper)];
    const [sunny, sunnyEnd] = ux < 0 ? [high, highEnd] : [low, lowEnd];
    const streak = [low, lowEnd, highEnd, high];
    fill(c, [...streak, middle], dim);
    fill(c, [sunny, sunnyEnd, at(-length, 0), middle], lit);
    fill(c, cap, face);
  });
  c.restore();
}
