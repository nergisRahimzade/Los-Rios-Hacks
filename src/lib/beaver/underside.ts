import type { Canvas, Point } from "@/lib/river/shapes";
import { brush, cut, fill, fur, inside, rim } from "./pen";

/* What the beaver does below the surface, which is y = 0. */

const belly = cut([[-300, -90, 1], [-300, 0], [-290, 70], [-236, 146], [-130, 196], [0, 208], [130, 196], [236, 146], [290, 70], [300, 0], [300, -90, 1]]);
const bellyShade = cut([[-330, -90, 1], [-256, -90, 1], [-256, -20], [-236, 70], [-170, 140], [-60, 186], [0, 230, 1], [-330, 240, 1]]);
const bellyWhite = cut([[-196, -90, 1], [-196, -10], [-170, 90], [-90, 150], [0, 162], [90, 150], [170, 90], [196, -10], [196, -90, 1]]);

const tail = cut([[96, 60, 1], [180, 96], [270, 92], [372, 120], [414, 176], [396, 228], [330, 240], [246, 204], [170, 170], [90, 150, 1]]);
const scales = Array.from({ length: 9 }, (_, i): Point[][] => [
  [[210 + i * 28, 70], [195 + i * 28, 165], [180 + i * 28, 260]],
  [[170 + i * 28, 70], [215 + i * 28, 165], [260 + i * 28, 260]],
]).flat();

const leg = cut([[-46, -60], [46, -60], [52, 20], [30, 70], [-30, 70], [-52, 20]]);
/** Webbed, with five toes */
const foot = cut([
  [-30, 56, 1], [-62, 118], [-84, 168, 1], [-52, 158], [-36, 186, 1], [-14, 164], [8, 192, 1], [26, 164], [56, 180, 1], [54, 150], [84, 152, 1], [56, 106], [30, 56, 1],
]);
const footShade: Point[] = [[-90, 50], [-6, 50], [-30, 200], [-120, 200]];

function drawLeg(c: Canvas, x: number, y: number, side: 1 | -1, turn: number, bent: number) {
  c.save();
  c.translate(x, y);
  c.scale(side, 1);
  c.rotate(turn);
  rim(c, leg, 8);
  fill(c, leg, fur.navy);
  // The foot folds up on its way forward.
  c.translate(0, 52);
  c.rotate(bent * 0.5);
  c.scale(1, 1 - 0.3 * Math.abs(bent));
  c.translate(0, -52);
  rim(c, foot, 7, fur.darkest);
  fill(c, foot, fur.red);
  inside(c, foot, () => {
    fill(c, footShade, fur.redShade);
    for (const toe of [-50, -14, 24, 54]) {
      brush(c, [[toe * 0.3, 82], [toe * 0.6, 116], [toe * 0.9, 150]], 5, fur.redShade, 0.2, 0.5);
    }
  });
  c.restore();
}

/** `stroke` counts the paddling in radians, `wag` turns the tail, and `sink` is how far it hangs lower. */
export function drawUnderside(c: Canvas, { stroke, wag, sink }: { stroke: number; wag: number; sink: number }) {
  c.save();
  c.translate(0, sink);
  c.save();
  c.translate(130, 120);
  c.rotate(wag);
  c.translate(-130, -120);
  rim(c, tail, 8);
  fill(c, tail, fur.shade);
  inside(c, tail, () => scales.forEach((line) => brush(c, line, 4, fur.light, 0, 0)));
  c.restore();
  drawLeg(c, -128, 182, -1, -0.3 + 0.24 * Math.sin(stroke), Math.cos(stroke));
  drawLeg(c, 134, 176, 1, -0.3 - 0.24 * Math.sin(stroke), -Math.cos(stroke));
  rim(c, belly);
  fill(c, belly, fur.navy);
  inside(c, belly, () => {
    fill(c, bellyWhite, fur.white);
    fill(c, bellyShade, fur.shade);
  });
  c.restore();
}
