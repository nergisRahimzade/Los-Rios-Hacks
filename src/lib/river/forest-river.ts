import { drawRiver, type Ribbon } from "./river";
import { singleRiver, type StripLayouts } from "./river-strip";

/** Windows that show the tall arrangement of Get involved. This matches the `tall` variant in globals.css. */
export const TALL = "(max-aspect-ratio: 1/1)";

const HEIGHT = 336;

/** The river at the foot of the panther's tree. Its heights count from the top of the strip. */
const banks = [
  [-60, 86, -60, 266], [260, 104, 256, 288], [620, 96, 612, 284], [980, 66, 976, 246],
  [1300, 64, 1296, 236], [1640, 86, 1636, 252], [1990, 112, 2000, 286],
];

const ribbons: Ribbon[] = [
  {
    color: "deep",
    from: 0,
    to: 20,
    across: [[0, 0.55], [3, 0.5], [7, 0.58], [10, 0.5], [16, 0.54]],
    half: [[0, 0.17], [4, 0.21], [8, 0.15], [12, 0.21], [16, 0.17]],
    phase: 1,
    line: [4, 10],
  },
  { color: "pale", from: 0, to: 20, across: 0, half: [[0, 0.12], [3, 0.18], [7, 0.09], [10, 0.17], [16, 0.12]], phase: 4 },
  {
    color: "pale",
    from: 3,
    to: 9,
    across: [[3, 0.92], [6, 0.88], [9, 0.78]],
    half: [[3, 0.03], [6, 0.06], [9, 0.04]],
    swell: 3,
    point: 3,
    phase: 1,
  },
];

const strip = (width: number, skipped: number) => {
  const shown = banks.map(([ax, ay, bx, by]) => [ax - skipped, ay, bx - skipped, by]);
  const draw = singleRiver(shown, (c, river, time) => drawRiver(c, river, { ribbons, sand: 1.6 }, time));
  return { width, height: HEIGHT, banks: shown, layOut: draw };
};

/** Tall windows show only a part of the same river. */
export const forestRiver = { wide: strip(1920, 0), narrow: strip(780, 200), narrowWindows: TALL } satisfies StripLayouts;
