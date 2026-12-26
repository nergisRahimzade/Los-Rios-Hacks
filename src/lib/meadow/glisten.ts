import { Dice } from "@/lib/falcon/ink";
import { water } from "@/lib/river/colors";
import { River } from "@/lib/river/river";
import type { Canvas } from "@/lib/river/shapes";
import type { Field } from "./layout";

const SUNLIT = "#fffdf4";
const QUIET = "#4d7fbf";

type Sliver = { x: number; y: number; width: number; height: number; color: string; phase: number; speed: number; drift: number };
type Star = { x: number; y: number; size: number; phase: number; speed: number };

/** The light on the water: slivers that open and close, gathered where the sun falls, and a few stars. */
export class Glisten {
  private readonly slivers: Sliver[] = [];
  private readonly stars: Star[];

  constructor({ width, height, river: pairs, light }: Field) {
    const dice = new Dice(77);
    const add = (x: number, y: number, w: number, h: number, color: string, speed = dice.roll(0.7, 1.5), drift = dice.roll(6, 16)) =>
      this.slivers.push({ x, y, width: w, height: h, color, phase: dice.roll(0, 6.28), speed, drift });
    const [winding, path, around, quiet] = light.counts;

    const river = new River(pairs);
    for (let i = 0; i < winding; i++) {
      const along = river.length * dice.roll(0.02, 0.8) ** 0.8;
      const [x, y] = river.at(along, dice.roll(0.12, 0.88));
      const [left, right] = [river.at(along, 0), river.at(along, 1)];
      const across = Math.hypot(left[0] - right[0], left[1] - right[1]);
      if (across < 14) continue;
      const color = dice.roll() < 0.75 ? water.foam : SUNLIT;
      add(x, y, Math.min(52, across * dice.roll(0.16, 0.34)), Math.max(1.8, Math.min(5, across * 0.022)), color, undefined, 3);
    }

    const { x, from, to, spread, lean, growth } = light.path;
    for (let i = 0; i < path; i++) {
      const t = dice.roll() ** 0.8;
      // Three dice together land near the middle most of the time.
      const side = (dice.roll() + dice.roll() + dice.roll() - 1.5) / 1.5;
      const color = dice.roll() < 0.62 ? water.foam : dice.roll() < 0.5 ? SUNLIT : water.pale;
      add(x + side * spread * (1.1 + t * 2.2) - lean * t, from + (to - from) * t, dice.roll(16, 40) + t * dice.roll(growth * 0.3, growth), dice.roll(1.6, 2.6) + t * 2.6, color);
    }
    for (let i = 0; i < around; i++) {
      const color = dice.roll() < 0.5 ? water.pale : water.foam;
      add(dice.roll(0, width), dice.roll(...light.around), dice.roll(18, light.longest), dice.roll(1.6, 3.4), color, dice.roll(0.5, 1));
    }
    for (let i = 0; i < quiet; i++) {
      add(dice.roll(0, width), dice.roll(light.quietFrom, height), dice.roll(30, 110) * light.quietSize, dice.roll(1.6, 2.8), QUIET, dice.roll(0.35, 0.7));
    }
    this.stars = light.stars.map(([starX, y, size], i) => ({ x: starX, y, size, phase: i * 2.4, speed: dice.roll(0.8, 1.3) }));
  }

  /** Draws the light between two heights. */
  draw(c: Canvas, time: number, from: number, to: number) {
    for (const { x, y, width, height, color, phase, speed, drift } of this.slivers) {
      if (y < from || y > to) continue;
      const open = Math.min(1, Math.sin(time * speed + phase) * 0.75 + 0.45);
      if (open < 0.06) continue;
      drawSliver(c, x + Math.sin(time * 0.35 + phase) * drift, y, width * open, height * (0.5 + open * 0.5), color);
    }
    for (const { x, y, size, phase, speed } of this.stars) {
      if (y < from - size || y > to + size) continue;
      const open = Math.min(1, Math.sin(time * speed + phase) * 0.9 + 0.35);
      if (open > 0.08) drawStar(c, x, y, size * open);
    }
  }
}

function drawSliver(c: Canvas, x: number, y: number, width: number, height: number, color: string) {
  c.beginPath();
  c.moveTo(x - width / 2, y);
  c.quadraticCurveTo(x, y - height * 1.5, x + width / 2, y);
  c.quadraticCurveTo(x, y + height * 1.5, x - width / 2, y);
  c.fillStyle = color;
  c.fill();
}

/** Four points, and the upright ones are longer. */
function drawStar(c: Canvas, x: number, y: number, size: number) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const reach = size * (i % 2 ? 0.2 : i % 4 ? 0.72 : 1.15);
    c.lineTo(x + Math.sin(angle) * reach, y - Math.cos(angle) * reach);
  }
  c.closePath();
  c.fillStyle = SUNLIT;
  c.fill();
}
