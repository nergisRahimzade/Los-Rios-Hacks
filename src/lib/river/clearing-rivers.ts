import { drawRiver, type Ribbon, type River } from "./river";
import type { Canvas } from "./shapes";
import { drawValleyRiver, valleyBanks } from "./valley-river";

/** Windows that show the tall, narrow arrangement of the clearing. This matches the `upright` variant in globals.css. */
export const UPRIGHT = "(max-aspect-ratio: 1/1) and (max-width: 48rem)";

/** One river across the clearing, on a strip that spans the window. */
export type StripLayout = {
  /** Size of the strip, in the units of the picture */
  width: number;
  height: number;
  banks: number[][];
  draw: (c: Canvas, river: River, time: number) => void;
};

export type StripName = "top" | "bottom";

const ledgeRiver = (width: number, height: number, banks: number[][], ribbons: Ribbon[]): StripLayout => ({
  width,
  height,
  banks,
  draw: (c, river, time) => drawRiver(c, river, { ribbons, sand: 1.6 }, time),
});

/** The part of the valley's river that lies in this section. The rest is at the top of Tracks. */
const valleyRiver = (width: number, height: number, banks: number[][]): StripLayout => ({
  width,
  height,
  banks: banks.map(([ax, ay, bx, by]) => [ax, ay + height, bx, by + height]),
  draw: drawValleyRiver,
});

/** The river over the ledge leaves on the left, turns out of sight, and comes back along the bottom. */
export const clearingRivers: Record<"wide" | "upright", Record<StripName, StripLayout>> = {
  wide: {
    top: ledgeRiver(
      1920,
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
    bottom: valleyRiver(1920, 230, valleyBanks.wide),
  },
  upright: {
    top: ledgeRiver(
      780,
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
    bottom: valleyRiver(780, 160, valleyBanks.upright),
  },
};
