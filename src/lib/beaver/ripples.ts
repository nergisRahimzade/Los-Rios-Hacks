import { water } from "@/lib/river/colors";
import { ellipse } from "@/lib/panther/pen";
import { brush, cut, fill, onBothSides, type Mark } from "./pen";
import { smooth, type Canvas, type Point } from "@/lib/river/shapes";

const arc = (rx: number, ry: number, from: number, to: number, y: number) =>
  Array.from({ length: 13 }, (_, i): Point => {
    const angle = from + ((to - from) * i) / 12;
    return [Math.cos(angle) * rx, y + Math.sin(angle) * ry];
  });

/** The water that it sits in. Two rings slowly widen around it. */
export function drawRipples(c: Canvas, time: number) {
  for (let i = 0; i < 2; i++) {
    const t = (time * 0.16 + i / 2) % 1;
    const width = 15 * Math.sin(Math.PI * t) ** 0.6;
    if (width < 1) continue;
    const [rx, ry] = [380 + 170 * t, 70 + 52 * t];
    brush(c, arc(rx, ry, -0.6, 1.1, 240), width, water.pale, 0.5, 0.5);
    brush(c, arc(rx, ry, 2.05, 3.7, 240), width, water.pale, 0.5, 0.5);
  }
  fill(c, ellipse(0, 262, 352, 56, 48), water.pale);
  fill(c, ellipse(0, 269, 343, 52, 48), water.mid);
}

/** The edge of the water where it closes around the beaver. The deeper it sits, the straighter that is. */
export function drawFoam(c: Canvas, sink: number) {
  const deep = smooth((sink - 20) / 70);
  if (deep < 1) {
    c.globalAlpha = 1 - deep;
    onBothSides(c, () => {
      brush(c, [[322, 222], [302, 246], [262, 272], [196, 296], [120, 306]], 24, water.mid, 0.2, 0.3);
      brush(c, [[338, 232], [312, 252], [268, 276], [200, 294], [126, 302]], 13, water.pale, 0.35, 0.45);
    });
  }
  if (deep > 0) {
    c.globalAlpha = deep;
    onBothSides(c, () => brush(c, [[346, 196], [322, 232], [230, 260], [110, 270], [-10, 272]], 20, water.pale, 0.3, 0.4));
  }
  c.globalAlpha = 1;
}

/** Where each sheet of water starts, where its tip goes, and half its width */
const sheets = [
  { x: 300, dx: 60, dy: -200, half: 34, color: water.foam },
  { x: 268, dx: 14, dy: -245, half: 27, color: water.pale },
  { x: 350, dx: 120, dy: -120, half: 34, color: water.pale },
];

/** x, sideways speed, upward speed, and size */
const drops = [
  [300, 150, 620, 13], [270, 60, 760, 10], [340, 260, 480, 12], [320, 210, 640, 8], [250, 30, 860, 8], [360, 330, 380, 9],
];

const SPLASH = 1.05;

/** `age` is in seconds. */
export function drawSplash(c: Canvas, age: number) {
  if (age < 0 || age > SPLASH) return;
  const rise = Math.sin(Math.PI * Math.min(1, age / 0.72)) ** 0.8;
  onBothSides(c, () => {
    if (age < 0.72) {
      for (const { x, dx, dy, half, color } of sheets) {
        const out = 0.4 + 0.6 * Math.min(1, age / 0.4);
        const [tipX, tipY] = [x + dx * out, 268 + dy * rise];
        const wide = half * (0.5 + 0.5 * rise);
        const marks: Mark[] = [
          [x - wide, 262], [x - wide * 0.4 + (tipX - x) * 0.3, 262 + dy * rise * 0.55], [tipX, tipY, 1],
          [x + (tipX - x) * 0.7 + wide * 0.6, 262 + dy * rise * 0.5], [x + wide, 262], [x, 262 + 18 * rise],
        ];
        fill(c, cut(marks), color);
      }
    }
    for (const [x, right, up, size] of drops) {
      const y = 240 - up * age + 1050 * age * age;
      if (y > 262) continue;
      const lean = Math.atan2(right, up - 2100 * age);
      c.save();
      c.translate(x + right * age, y);
      c.rotate(lean);
      fill(c, cut([[0, -size * 1.7, 1], [size * 0.8, -size * 0.2], [size * 0.7, size * 0.7], [0, size], [-size * 0.7, size * 0.7], [-size * 0.8, -size * 0.2]]), water.pale);
      c.restore();
    }
  });
}

/** Bits of leaf that fall as it eats */
export function drawCrumbs(c: Canvas, time: number, color: string) {
  for (let i = 0; i < 4; i++) {
    const t = (time * 0.75 + i * 0.27) % 1;
    const side = i % 2 ? 1 : -1;
    const x = side * (46 + i * 9 + 34 * t);
    const y = 172 + 110 * t * t;
    c.save();
    c.translate(x, y);
    c.rotate(side * (0.4 + t * 5));
    const size = 9 * Math.min(1, 6 * t) * Math.min(1, (1 - t) * 5);
    if (size > 0.5) fill(c, cut([[-size, 0, 1], [0, -size * 0.6], [size, 0, 1], [0, size * 0.6]]), color);
    c.restore();
  }
}
