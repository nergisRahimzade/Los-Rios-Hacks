import type { Ribbon, RiverLook } from "./river";

/** Windows that show the tall, narrow arrangement of the clearing. This matches the `upright` variant in globals.css. */
export const UPRIGHT = "(max-aspect-ratio: 1/1) and (max-width: 48rem)";

/** One river across the clearing, on a strip that spans the window. */
export type StripLayout = {
  /** Size of the strip, in the units of the picture */
  width: number;
  height: number;
  banks: number[][];
  look: RiverLook;
};

export type StripName = "top" | "bottom";

/** A strip starts some way down the picture. Its banks are easier to read, and to change, in the picture's units. */
const strip = (width: number, from: number, to: number, banks: number[][], ribbons: Ribbon[]): StripLayout => ({
  width,
  height: to - from,
  banks: banks.map(([ax, ay, bx, by]) => [ax, ay - from, bx, by - from]),
  look: { ribbons, sand: 1.6 },
});

/** The river over the ledge leaves on the left, turns out of sight, and comes back along the bottom. */
export const clearingRivers: Record<"wide" | "upright", Record<StripName, StripLayout>> = {
  wide: {
    top: strip(
      1920,
      0,
      570,
      [
        [1996, 228, 1990, 100], [1806, 242, 1800, 114], [1506, 260, 1500, 128], [1160, 274, 1150, 140],
        [820, 300, 800, 164], [505, 356, 470, 214], [205, 450, 180, 292], [-60, 502, -60, 336],
      ],
      [
        {
          color: "deep",
          from: 0,
          to: 20,
          across: [[0, 0.54], [3, 0.5], [7, 0.58], [11, 0.5], [16, 0.54]],
          half: [[0, 0.2], [4, 0.16], [8, 0.21], [12, 0.15], [16, 0.2]],
          phase: 2,
          line: [2, 9],
        },
        { color: "pale", from: 0, to: 20, across: 0, half: [[0, 0.15], [3, 0.09], [7, 0.16], [11, 0.08], [16, 0.15]], phase: 3 },
        {
          color: "pale",
          from: 5,
          to: 13,
          across: [[5, 0.78], [9, 0.86], [13, 0.9]],
          half: [[5, 0.03], [9, 0.06], [13, 0.04]],
          swell: 3,
          point: 3,
          phase: 5,
        },
      ],
    ),
    bottom: strip(
      1920,
      1090,
      1440,
      [
        [-60, 1196, -60, 1362], [240, 1176, 236, 1328], [620, 1162, 612, 1306], [960, 1164, 956, 1316],
        [1260, 1184, 1240, 1352], [1500, 1198, 1500, 1376], [1730, 1180, 1750, 1360], [1990, 1118, 2010, 1286],
      ],
      [
        {
          color: "deep",
          from: 0,
          to: 20,
          across: [[0, 0.55], [3, 0.5], [7, 0.58], [10, 0.5], [16, 0.54]],
          half: [[0, 0.17], [4, 0.21], [8, 0.15], [12, 0.21], [16, 0.17]],
          phase: 1,
          line: [4, 11],
        },
        { color: "pale", from: 0, to: 20, across: 0, half: [[0, 0.12], [3, 0.18], [7, 0.09], [10, 0.17], [16, 0.12]], phase: 4 },
        {
          color: "pale",
          from: 5,
          to: 12,
          across: [[5, 0.92], [8, 0.88], [12, 0.78]],
          half: [[5, 0.03], [8.6, 0.06], [12, 0.04]],
          swell: 3,
          point: 3,
          phase: 1,
        },
      ],
    ),
  },
  upright: {
    top: strip(
      780,
      0,
      470,
      [
        [850, 218, 840, 80], [548, 256, 540, 114], [336, 298, 320, 148], [132, 356, 120, 202], [-60, 406, -60, 240],
      ],
      [
        {
          color: "deep",
          from: 0,
          to: 9,
          across: [[0, 0.5], [3, 0.54], [6, 0.5]],
          half: [[0, 0.2], [3, 0.16], [6, 0.2]],
          phase: 2,
          line: [1, 5],
        },
        { color: "pale", from: 0, to: 9, across: 0, half: [[0, 0.15], [3, 0.09], [6, 0.15]], phase: 3 },
      ],
    ),
    bottom: strip(
      780,
      1530,
      1860,
      [
        [-60, 1616, -60, 1770], [160, 1596, 156, 1740], [400, 1602, 392, 1752], [620, 1626, 620, 1780], [850, 1580, 860, 1730],
      ],
      [
        {
          color: "deep",
          from: 0,
          to: 9,
          across: [[0, 0.52], [3, 0.58], [6, 0.5]],
          half: [[0, 0.17], [3, 0.2], [6, 0.16]],
          phase: 1,
          line: [1, 5],
        },
        { color: "pale", from: 0, to: 9, across: 0, half: [[0, 0.12], [2.5, 0.17], [5, 0.1]], phase: 4 },
      ],
    ),
  },
};
