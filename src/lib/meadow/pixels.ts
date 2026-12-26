import { navy, water } from "@/lib/river/colors";
import type { Canvas } from "@/lib/river/shapes";

/** Units in one pixel of a mascot */
export const PIXEL = 2;

/** Keeps everything on one grid of pixels, so that nothing looks blurry or uneven. */
export const onGrid = (n: number) => Math.round(n / PIXEL) * PIXEL;

function drawDot(c: Canvas, x: number, y: number, size: number, color: string) {
  c.fillStyle = color;
  c.fillRect(onGrid(x), onGrid(y), size, size);
}

/** Draws rows of letters as pixels. Letters without a color stay empty. */
function drawRows(c: Canvas, rows: string[], x: number, y: number, size: number, colors: Record<string, string>) {
  const [left, top] = [onGrid(x), onGrid(y)];
  rows.forEach((row, j) =>
    [...row].forEach((letter, i) => {
      if (!colors[letter]) return;
      c.fillStyle = colors[letter];
      c.fillRect(left + i * size, top + j * size, size, size);
    }),
  );
}

const HEART = [".##.##.", "#rr#hr#", "#rrrrr#", ".#rrr#.", "..#r#..", "...#..."];
const heartColors = { "#": "#3a0a1c", r: "#e2514e", h: "#ffd0c0" };
export const drawHeart = (c: Canvas, x: number, y: number) => drawRows(c, HEART, x - 10, y, 3, heartColors);

/** The z of someone asleep */
export const drawZ = (c: Canvas, x: number, y: number, size: number) => drawRows(c, ["####", "..#.", ".#..", "####"], x, y, size, { "#": navy });

export const drawDrop = (c: Canvas, x: number, y: number, size = 4) => drawDot(c, x, y, size, water.foam);

/** Half circles of ripples in front of a swimmer. `reach` is half the width of the first one, in pixels. */
export function drawWake(c: Canvas, x: number, y: number, reach: number) {
  const rows: [down: number, color: string][] = [[0, water.foam], [5, water.pale], [11, "#7fb0da"]];
  rows.forEach(([down, color], row) => {
    const half = Math.round(reach - row * 3 + down * 2);
    c.fillStyle = color;
    for (let step = -half; step <= half; step++) {
      // The outer ones have gaps.
      if (row && Math.abs((step * 7 + row * 13) % 23) < 6) continue;
      const bow = Math.round(Math.sqrt(1 - (step / half) ** 2) * (4 + row * 3));
      c.fillRect(onGrid(x) + step * PIXEL, onGrid(y) + bow * PIXEL, PIXEL, PIXEL);
    }
  });
}
