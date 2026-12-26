import { spline, type Canvas } from "@/lib/river/shapes";
import { icons, iconOf, ICON_STROKE, type IconName } from "./icons";
import { Dice, eased, mixed, paint, plumage, trace } from "./ink";

const NAVY = "#262c66";
const GOLD = "#efc67c";

/** A feather of the falcon that shows a track. It is a curved shaft with two rows of barbs, turned in the air its own way. */
type Feather = {
  length: number;
  width: number;
  /** Which way its tip points, in radians */
  angle: number;
  /** How far the shaft curls, and how far it curls again near the tip */
  bend: number;
  wave: number;
  /** How far it's turned about its own shaft, and how much that changes along it */
  roll: number;
  curl: number;
  /** How hollow it is */
  cup: number;
  /** Where the wind has split it: along the shaft, and on which side */
  gaps: [along: number, side: number][];
  /** Which barbs are dark, counted from the quill */
  bars: number[];
  /** Small differences between the barbs */
  rag: number[];
};

const degrees = Math.PI / 180;

export const trackFeathers: Feather[] = (
  [
    [372, 112, 206, -1.4, 0.855, 0.12, 1.05, 0.38, [[0.36, 1], [0.7, -1]], [2, 5, 8]],
    [300, 150, 151, 1.45, 0.5, -0.2, -0.75, 0.62, [[0.52, -1], [0.3, 1], [0.78, 1]], [1, 4, 6, 9]],
    [236, 92, 252, -1.6, -0.6, 0.35, 1.5, 0.3, [[0.62, 1]], [3, 6]],
    [352, 86, 172, 1, 1.2, -0.28, -1.2, 0.35, [[0.3, -1], [0.55, 1], [0.8, -1]], [2, 4, 7, 9]],
    [300, 124, 127, -1.4, 0.85, 0.3, 0.9, 0.55, [[0.44, -1], [0.68, 1]], [1, 3, 6, 8]],
    [204, 120, 228, 1.8, 0.4, -0.1, -1, 0.7, [[0.34, 1], [0.48, -1], [0.72, -1]], [4, 7]],
  ] as [number, number, number, number, number, number, number, number, [number, number][], number[]][]
).map(([length, width, angle, bend, wave, roll, curl, cup, gaps, bars], i) => {
  const dice = new Dice(300 + i * 7);
  const rag = Array.from({ length: 26 }, () => dice.roll(-1, 1));
  return { length, width, angle: angle * degrees, bend, wave, roll, curl, cup, gaps, bars, rag };
});

const blue = {
  face: "#eef7f8", shade: "#a9d0e0", bar: plumage.blue, barShade: plumage.deep, tip: plumage.black, tipShade: plumage.soft,
  back: "#8fbfd4", edge: GOLD, shaft: plumage.deep, down: "#d3e8ee",
};
const golden = {
  face: "#f6d596", shade: "#e2ae5c", bar: "#dca765", barShade: "#c08c48", tip: "#c98f45", tipShade: "#c98f45",
  back: "#f3cf8c", edge: "#fff6e6", shaft: "#a8743a", down: "#f6d596",
};

/** The spot along the shaft that the feather is placed by, and where the first barbs grow */
const HOLD = 0.47;
const FIRST = 0.15;
const BARBS = 11;

/** Places along the shaft, from the quill (0) to the tip (1): x, y, and the way it points */
function shaftOf({ angle, bend, wave, length }: Feather, flutter: number) {
  const count = 30;
  const heading = (t: number) =>
    angle + bend * (t - HOLD) + wave * Math.sin((t - HOLD) * 5) * 0.5 + flutter * (t - HOLD) ** 2 * 1.6;
  const points = [[0, 0, heading(0)]];
  for (let i = 1; i <= count; i++) {
    const [x, y] = points[i - 1];
    const way = heading((i - 0.5) / count);
    points.push([x + (Math.cos(way) * length) / count, y + (Math.sin(way) * length) / count, heading(i / count)]);
  }
  const at = (t: number) => {
    const place = Math.max(0, Math.min(count - 1e-6, t * count));
    const i = Math.floor(place);
    return points[i].map((value, k) => mixed(value, points[i + 1][k], place - i));
  };
  const [middleX, middleY] = at(HOLD);
  return (t: number) => {
    const [x, y, way] = at(t);
    return [x - middleX, y - middleY, way];
  };
}

const widthAt = (t: number) => (t < 0.13 ? 0 : Math.sin(Math.PI * ((t - 0.13) / 0.87) ** 0.78) ** 0.62);

type Look = {
  x: number;
  y: number;
  size: number;
  time: number;
  picked?: boolean;
  /** Extra turns on the page, and about its own shaft, while it falls */
  spin?: number;
  turn?: number;
  /** Its track's picture, and how big the badge around it is. Loose feathers have none. */
  badge?: { icon: IconName; radius: number };
};

/** Draws one of the six feathers. */
export function drawFeather(c: Canvas, index: number, look: Look) {
  const feather = trackFeathers[index];
  const { x, y, time, picked = false, spin = 0, turn = 0, badge } = look;
  const { width, roll, curl, cup, gaps, bars, rag } = feather;
  const colors = picked ? golden : blue;
  const size = look.size * (picked ? 1.07 : 1);
  const flutter = 0.16 * Math.sin(time * 5.3 + index * 2.1) + 0.08 * Math.sin(time * 11 + index);
  const shaft = shaftOf(feather, flutter);
  const rollAt = (t: number) => roll + curl * (t - HOLD) + turn + 0.1 * Math.sin(time * 4 + index + t * 3);

  /** A point of the feather's edge. A side that turns away from the viewer gets narrower, and leans along the shaft. */
  const edgePoint = (t: number, side: number, reach: number, lean: number, tilt: number) => {
    const [px, py, way] = shaft(Math.min(1, t));
    const out = width * 0.5 * (side < 0 ? 0.86 : 1) * widthAt(Math.min(0.995, t)) * tilt * reach;
    const along = Math.abs(out) * lean + width * 0.1 * (1 - Math.abs(tilt)) * reach;
    return [
      px - Math.sin(way) * out * side + Math.cos(way) * along,
      py + Math.cos(way) * out * side + Math.sin(way) * along,
    ];
  };

  const step = (1 - FIRST) / BARBS;
  const barbs = [-1, 1]
    .flatMap((side) =>
      Array.from({ length: BARBS }, (_, i) => {
        const [from, to] = [FIRST + step * i, FIRST + step * (i + 1)];
        const middle = (from + to) / 2;
        const hollow = rollAt(middle) + side * cup;
        const tilt = Math.cos(hollow);
        const splitIn = (start: number) => gaps.some(([at, on]) => on === side && at >= start && at < start + step);
        const [torn, afterTear] = [splitIn(from), splitIn(from - step)];
        const reach = 1 + 0.07 * rag[(i + (side > 0 ? 13 : 0)) % rag.length];
        const point = (t: number, part: number, lean: number) => edgePoint(t, side, part, lean, tilt);
        const points =
          i === BARBS - 1
            ? [shaft(from), point(from, reach, 0.5), point(middle, 1, 0.4), shaft(1)]
            : [
                shaft(from),
                point(from, reach * (afterTear ? 0.72 : 1), afterTear ? 1 : 0.5),
                point(middle, reach * 1.03, 0.52),
                point(to, reach * (torn ? 0.42 : 1), torn ? 0.12 : 0.5),
                shaft(to),
              ];
        const back = tilt < 0;
        const shade = back || side * Math.sin(hollow) * Math.cos(shaft(middle)[2]) < -0.12;
        const color =
          i >= BARBS - 2 ? (shade ? colors.tipShade : colors.tip)
          : bars.includes(i) ? (shade ? colors.barShade : colors.bar)
          : back ? colors.back
          : shade ? colors.shade
          : colors.face;
        return { points, color, i, depth: Math.sin(rollAt(middle)) * side };
      }),
    )
    .sort((a, b) => a.depth - b.depth || a.i - b.i);

  /** Loose down at the quill, pulled along by the wind */
  const down = [-1, 1, -1, 1].map((side, n) => {
    const [px, py, way] = shaft(0.1 + n * 0.022);
    const length = width * (0.34 + 0.05 * n);
    const angle = way + side * (0.95 - 0.1 * n) + 0.2 * Math.sin(time * 7 + n * 1.9 + index);
    const point = (reach: number, aside: number) => [
      px + Math.cos(angle - side * aside) * length * reach,
      py + Math.sin(angle - side * aside) * length * reach,
    ];
    const outline = [[px, py], point(0.4, -0.32), point(0.8, 0.12), point(1.25, 0.5), point(0.75, 0.42), point(0.35, 0.3)];
    return spline([...outline, outline[0]], 5);
  });

  const stem = Array.from({ length: 16 }, (_, i) => shaft((i / 15) * 0.97));
  const drawStem = (thickness: number, color: string) => {
    c.beginPath();
    stem.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
    c.lineWidth = thickness;
    c.strokeStyle = color;
    c.stroke();
  };
  const drawOutlined = (points: number[][], thickness: number, color: string) => {
    paint(c, points, color);
    c.lineWidth = thickness;
    c.strokeStyle = color;
    c.stroke();
  };

  c.save();
  c.translate(x, y);
  c.rotate(spin);
  c.scale(size, size);
  c.lineJoin = c.lineCap = "round";
  if (badge) {
    // Its flat shadow falls down and to the right, whichever way the feather is turned.
    c.save();
    c.translate(Math.cos(spin) * 8 + Math.sin(spin) * 13, Math.cos(spin) * 13 - Math.sin(spin) * 8);
    c.beginPath();
    for (const { points } of barbs) points.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
    c.fillStyle = "rgba(38, 44, 102, 0.24)";
    c.fill();
    c.restore();
  }
  for (const { points } of barbs) {
    trace(c, points);
    c.lineWidth = 11;
    c.strokeStyle = colors.edge;
    c.stroke();
  }
  drawStem(11, colors.edge);
  for (const tuft of down) drawOutlined(tuft, 9, colors.edge);
  for (const tuft of down) drawOutlined(tuft, 0.5, colors.down);
  for (const { points, color } of barbs) drawOutlined(points, 0.9, color);
  drawStem(5, colors.shaft);
  c.restore();

  if (badge && badge.radius > 0.7) {
    const radius = badge.radius * (picked ? 1.07 : 1);
    c.beginPath();
    c.arc(x, y, radius, 0, Math.PI * 2);
    c.fillStyle = NAVY;
    c.fill();
    drawIcon(c, badge.icon, x, y, radius / 38, picked ? GOLD : "#fbe9c0", NAVY);
  }
}

const paths = new Map<string, Path2D>();
function pathOf(d: string) {
  let path = paths.get(d);
  if (!path) paths.set(d, (path = new Path2D(d)));
  return path;
}

function drawIcon(c: Canvas, name: keyof typeof icons, x: number, y: number, size: number, color: string, behind: string) {
  const { fill, stroke, cut, top } = iconOf(name);
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.lineCap = "round";
  c.lineWidth = ICON_STROKE;
  c.fillStyle = c.strokeStyle = color;
  if (fill) c.fill(pathOf(fill));
  if (stroke) c.stroke(pathOf(stroke));
  c.fillStyle = behind;
  if (cut) c.fill(pathOf(cut));
  c.fillStyle = color;
  if (top) c.fill(pathOf(top));
  c.restore();
}

/** A wisp of loose down for the air behind the falcon, pale and curled */
function drawWisp(c: Canvas, x: number, y: number, length: number, angle: number, bend: number) {
  const point = (t: number, out: number) => [
    x + Math.cos(angle + bend * t) * length * t - Math.sin(angle) * out,
    y + Math.sin(angle + bend * t) * length * t + Math.cos(angle) * out,
  ];
  const half = length * 0.17;
  const lower = [point(1, 0), point(0.72, half * 0.5), point(0.35, half * 0.8), point(0, 0)];
  paint(c, spline([point(0, 0), point(0.35, -half), point(0.75, half * -0.8), ...lower], 5), "#eef7f8");
  paint(c, spline([point(0, 0), point(0.4, half * 0.1), ...lower], 5), "#a9d0e0");
}

const AIR = 3200;
const wisps = (() => {
  const dice = new Dice(91);
  return [250, 470, 610, 700, 520, 820, 300].map((y) => ({
    x: dice.roll(0, AIR),
    y: y + dice.roll(-30, 30),
    speed: dice.roll(1.1, 1.7),
    length: dice.roll(34, 57),
    phase: dice.roll(0, 9),
  }));
})();

/** Loose down that the wind carries off to the left, between two edges of the view */
export function drawWisps(c: Canvas, [left, right]: [number, number], travelled: number, story: number) {
  const size = eased(0.85, 1.4, story);
  if (!size) return;
  for (const { x, y, speed, length, phase } of wisps) {
    const at = ((((x - travelled * speed + 600) % AIR) + AIR) % AIR) - 600;
    if (at < left - 80 || at > right + 80) continue;
    drawWisp(c, at, y + 26 * Math.sin(at / 210 + phase), length * size, at / 260 + phase, 0.9 * Math.sin(at / 170 + phase));
  }
}
