import { water } from "./colors";
import { drawBanks, waterline, type River } from "./river";
import { fill, inside, type Canvas, type Point } from "./shapes";

/**
 * The river between About and Tracks. Each section draws its own half on its own canvas, so both use these
 * banks and this drawing. The heights count from the line where the sections meet, in units of About's picture.
 */
export const valleyBanks = {
  wide: [
    [-60, -124, -60, 90], [240, -144, 236, 64], [620, -158, 612, 40], [960, -156, 956, 54],
    [1260, -136, 1240, 80], [1500, -122, 1500, 86], [1730, -140, 1750, 58], [1990, -202, 2010, 24],
  ],
  upright: [[-60, -74, -60, 74], [160, -94, 156, 50], [400, -88, 392, 62], [620, -64, 620, 84], [850, -110, 860, 40]],
};

/** How far the water runs in a second, in river widths */
const FLOW = 0.42;

/** The pattern in the water repeats after this many river widths. */
const REPEAT = 18;

/** Where a streak lies: along the river, across it from the upper bank (0) to the lower one (1), and how big it is */
type Streak = { along: number; length: number; across: number; half: number; color: string; speed: number };

const deepWater: Streak[] = [
  { along: 0, length: 8.4, across: 0.5, half: 0.18, color: water.deep, speed: 0.8 },
  { along: 6.6, length: 7.2, across: 0.6, half: 0.17, color: water.deep, speed: 0.8 },
  { along: 12.4, length: 7.4, across: 0.46, half: 0.16, color: water.deep, speed: 0.8 },
];

/** Uneven on purpose, but the same every time */
const uneven = (i: number, step: number) => (i * step) % 1;

const streaks: Streak[] = Array.from({ length: 54 }, (_, i) => {
  const across = 0.17 + (0.76 * ((i % 17) + uneven(i, 0.618))) / 17;
  return {
    along: uneven(i, 0.7549) * REPEAT,
    length: 1.6 + 2.8 * uneven(i, 0.5698),
    across,
    half: 0.008 + 0.014 * uneven(i, 0.8192),
    color: [water.mid, water.pale, water.mid, water.deep][i % 4],
    speed: 0.9 + 0.5 * across,
  };
});

/** A band that swells from one end and thins out at the other. A low `taper` keeps it thick for longer. */
function drawStreak(c: Canvas, river: River, { length, across, half, color }: Streak, along: number, taper: number) {
  if (along + length < 0 || along > river.length) return;
  const steps = Math.max(10, Math.min(40, Math.round(length * 5)));
  const upper: Point[] = [];
  const lower: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const reach = half * Math.sin(Math.PI * t) ** taper;
    upper.push(river.at(along + length * t, across - reach));
    lower.push(river.at(along + length * t, across + reach));
  }
  fill(c, [...upper, ...lower.reverse()], color);
}

/** `time` is in seconds. `behind` is how far the view has flown along the river, in river widths, leaving the water behind. */
export function drawValleyRiver(c: Canvas, river: River, time: number, behind = 0) {
  drawBanks(c, river, { ribbons: [], sand: 1.6 });
  fill(c, waterline(river, 1.6), water.shoreline);
  const edge = waterline(river);
  fill(c, edge, water.mid);
  inside(c, edge, () => {
    const flow = (streak: Streak, taper: number) => {
      const start = (streak.along + (time * FLOW - behind) * streak.speed) % REPEAT;
      // A negative start leaves a copy's length before the river, and the loop covers the rest.
      for (let along = start - REPEAT; along < river.length; along += REPEAT) drawStreak(c, river, streak, along, taper);
    };
    // The pale water along both banks
    for (const across of [0.03, 0.985]) {
      const half = across < 0.5 ? 0.1 : 0.05;
      drawStreak(c, river, { along: 0, length: river.length + 2, across, half, color: water.pale, speed: 0 }, -1, 0.05);
    }
    for (const streak of deepWater) flow(streak, 0.5);
    for (const streak of streaks) flow(streak, 0.9);
  });
}

let time = 0;
let last = 0;

/**
 * Seconds that the rivers have flowed. Canvases drawn in the same frame get the same time, so the two halves
 * of the valley's river always meet. While the rivers are held still, it doesn't go on.
 */
export function riverTime(still: boolean) {
  const now = Number(document.timeline.currentTime);
  if (!still) time += Math.max(0, Math.min(60, now - last)) / 1000;
  last = now;
  return time;
}
