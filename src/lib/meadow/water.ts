import { navy, water } from "@/lib/river/colors";
import { fillEllipse, type Canvas } from "@/lib/river/shapes";
import { Stream } from "@/lib/river/stream";
import { Glisten } from "./glisten";
import type { Field } from "./layout";

const petal = { lit: "#8ea6ee", shade: "#6d84d8", heart: "#eef2ff", middle: "#fffaf0" };

/** A nemophila that lies on the water: five round petals around a pale heart */
function drawBlossom(c: Canvas, x: number, y: number, size: number, turn: number) {
  fillEllipse(c, x + 3, y + size * 0.42, size * 1.05, size * 0.3, "rgba(38, 60, 130, 0.35)");
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(1, 0.5);
  const around = (reach: number, rx: number, ry: number, color: (i: number) => string, offset = 0) => {
    for (let i = 0; i < 5; i++) {
      c.save();
      c.rotate((i * Math.PI * 2) / 5 - Math.PI / 2 + offset);
      fillEllipse(c, size * reach, 0, size * rx, size * ry, color(i));
      c.restore();
    }
  };
  around(0.56, 0.5, 0.43, (i) => (i === 1 || i === 2 ? petal.shade : petal.lit));
  around(0.3, 0.3, 0.2, () => petal.heart);
  fillEllipse(c, 0, 0, size * 0.24, size * 0.24, petal.middle);
  around(0.27, 0.055, 0.055, () => navy, Math.PI / 5);
  c.restore();
}

/** Seconds that a ring takes to fade out, and how long its second circle waits */
const RING_LIFE = 1.5;
const RING_GAP = 0.42;
const MOST_RINGS = 40;

type Ring = { x: number; y: number; size: number; age: number };

/** What moves on the river's end: bands of the current, blossoms, light, and rings where something touches it. */
export class MeadowWater {
  private readonly streams: Stream[];
  private readonly glisten: Glisten;
  private rings: Ring[] = [];

  constructor(private readonly field: Field) {
    this.streams = field.streams.map(({ course, ...look }) => new Stream(course, look));
    this.glisten = new Glisten(field);
  }

  addRing(x: number, y: number, size = 1) {
    this.rings.push({ x, y, size, age: 0 });
    if (this.rings.length > MOST_RINGS) this.rings.shift();
  }

  /** Lets the rings grow. */
  live(seconds: number) {
    for (const ring of this.rings) ring.age += seconds;
    this.rings = this.rings.filter(({ age }) => age < RING_LIFE + RING_GAP);
  }

  /** Draws what lies between two heights. */
  draw(c: Canvas, time: number, from: number, to: number) {
    for (const stream of this.streams) if (stream.bottom > from && stream.top < to) stream.draw(c, time);
    for (const ring of this.rings) this.drawRing(c, ring);
    this.field.blossoms.forEach(([x, y, size, turn], i) => {
      if (y < from - 30 || y > to + 30) return;
      const sway = time * 0.5 + i * 1.9;
      drawBlossom(c, x + 9 * Math.sin(sway * 0.7), y + 2.5 * Math.sin(sway * 1.9), size, turn + 0.12 * Math.sin(sway));
    });
    this.glisten.draw(c, time, from, to);
  }

  private drawRing(c: Canvas, { x, y, size, age }: Ring) {
    for (const [wait, color] of [[0, water.foam], [RING_GAP, water.pale]] as const) {
      const t = (age - wait) / RING_LIFE;
      if (t <= 0 || t >= 1) continue;
      const reach = (12 + t * (this.field.pace < 1 ? 52 : 74)) * size;
      const thin = 1 - t;
      c.beginPath();
      c.ellipse(x, y, reach, reach * 0.36, 0, 0, Math.PI * 2);
      c.ellipse(x, y - thin * 1.2, Math.max(0, reach - 5 * thin - 0.4), Math.max(0, reach * 0.36 - 3.4 * thin - 0.3), 0, 0, Math.PI * 2, true);
      c.fillStyle = color;
      c.fill("evenodd");
    }
  }
}
