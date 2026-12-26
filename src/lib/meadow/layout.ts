import { water } from "@/lib/river/colors";
import type { Point } from "@/lib/river/shapes";
import type { Course } from "@/lib/river/stream";

type Box = { left: number; top: number; right: number; bottom: number };

/** Light on the water: slivers in the sun's path, some in the wide water, and quiet ones around the footer */
type Light = {
  /** How many lie on the winding part, in the sun's path, around it, and at the footer */
  counts: [winding: number, path: number, around: number, quiet: number];
  /** The sun's path widens from `spread` toward its end, and leans to the left. */
  path: { x: number; from: number; to: number; spread: number; lean: number; growth: number };
  around: [from: number, to: number];
  quietFrom: number;
  /** The longest sliver around the path, and the size of the quiet ones */
  longest: number;
  quietSize: number;
  stars: [x: number, y: number, size: number][];
};

/** Where each mascot lives. Homes are where they are when nothing moves. */
type Homes = {
  hawk: { home: Point; sky: Box; perches: Point[] };
  falcon: { home: Point; sky: Box; perches: Point[] };
  /** To get between the meadow and the shore it goes by way of `gate`, around the bushes. */
  cougar: { home: Point; meadow: Point[]; shore: Point[]; gate: Point };
  /** It gets up the river by way of `gate`. */
  beaver: { home: Point; water: Box; upstream: Point[]; gate: Point };
};

/** One arrangement of the river's end. globals.css and the pictures in public/images/meadow use the same units. */
export type Field = {
  width: number;
  height: number;
  /** The banks of the winding part, as in the River class */
  river: number[][];
  streams: { color: string; phase: number; swell?: number; point: number; course: Course }[];
  light: Light;
  /** Blossoms that came off the bank */
  blossoms: [x: number, y: number, size: number, turn: number][];
  homes: Homes;
  /** How fast and how far the mascots move, next to the wide arrangement */
  pace: number;
};

export const fields: Record<"wide" | "tall", Field> = {
  wide: {
    width: 1920,
    height: 2260,
    river: [
      [957, 1280, 963, 1280], [1000, 1296, 1016, 1292], [1070, 1316, 1100, 1310], [1082, 1342, 1132, 1342],
      [990, 1366, 1052, 1378], [860, 1394, 944, 1412], [800, 1438, 900, 1450], [838, 1490, 966, 1482],
      [930, 1546, 1130, 1516], [990, 1600, 1270, 1564], [1000, 1660, 1370, 1630], [950, 1740, 1420, 1710],
      [880, 1850, 1460, 1840],
    ],
    streams: [
      { color: water.pale, phase: 2, point: 0.6, course: [[-60, 1764, 16], [160, 1726, 20], [420, 1700, 18], [680, 1720, 12], [860, 1760, 4]] },
      { color: water.pale, phase: 5, point: 0.7, course: [[1980, 1742, 16], [1840, 1772, 18], [1660, 1792, 12], [1520, 1790, 4]] },
      { color: water.mid, phase: 3, point: 0.7, course: [[-60, 1896, 26], [260, 1866, 32], [620, 1878, 26], [960, 1916, 16], [1220, 1930, 5]] },
      { color: water.mid, phase: 6, point: 0.7, course: [[1980, 1906, 24], [1700, 1926, 28], [1420, 1948, 16], [1200, 1952, 4]] },
      { color: water.current, phase: 1, swell: 0.3, point: 0.5, course: [[330, 1938, 6], [700, 1956, 9], [1120, 1992, 8], [1500, 2000, 3]] },
      // From here on they wind around the footer's words, so that those stay on deep water.
      { color: water.mid, phase: 8, point: 0.7, course: [[-60, 1986, 20], [120, 1990, 24], [330, 1978, 16], [560, 1970, 5]] },
      { color: water.mid, phase: 4, point: 0.75, course: [[1980, 2022, 20], [1760, 2034, 26], [1500, 2060, 18], [1230, 2066, 12], [930, 2042, 4]] },
      { color: water.mid, phase: 7, point: 0.65, course: [[-60, 2174, 34], [240, 2176, 36], [560, 2204, 28], [900, 2216, 20], [1240, 2202, 12], [1480, 2196, 4]] },
      { color: water.pale, phase: 9, point: 0.6, course: [[-60, 2188, 9], [180, 2186, 12], [430, 2204, 10], [660, 2220, 4]] },
      { color: water.current, phase: 2, swell: 0.4, point: 0.5, course: [[900, 2140, 5], [1200, 2154, 9], [1620, 2138, 8], [1900, 2146, 3]] },
    ],
    light: {
      counts: [64, 120, 70, 26],
      path: { x: 1210, from: 1760, to: 1950, spread: 150, lean: 60, growth: 70 },
      around: [1760, 1970],
      quietFrom: 1980,
      longest: 74,
      quietSize: 1,
      stars: [
        [1130, 1630, 13], [1262, 1710, 19], [1180, 1792, 25], [1420, 1848, 17], [1010, 1866, 21], [1300, 1912, 27], [700, 1842, 14],
        [190, 1782, 15], [1720, 1882, 18], [540, 1916, 16], [870, 1462, 9], [1640, 1814, 12], [1096, 1956, 14],
      ],
    },
    // They keep clear of the footer's words.
    blossoms: [
      [1010, 1886, 15, 0.3], [1112, 1978, 18, -0.4], [968, 2018, 13, 0.9], [934, 2134, 19, 0.2],
      [1330, 2180, 16, -0.7], [700, 1932, 12, 0.5], [620, 2230, 17, -0.2], [1716, 1970, 14, 0.4],
    ],
    homes: {
      hawk: { home: [470, 1400], sky: { left: 130, top: 1290, right: 1240, bottom: 1530 }, perches: [[566, 1592]] },
      falcon: { home: [1360, 1390], sky: { left: 720, top: 1310, right: 1800, bottom: 1530 }, perches: [[1732, 1150]] },
      cougar: {
        home: [1550, 1720],
        meadow: [[1470, 1650], [1560, 1600], [1660, 1596], [1790, 1580], [1860, 1560], [1600, 1650]],
        shore: [[1530, 1722], [1590, 1716]],
        gate: [1560, 1652],
      },
      beaver: {
        home: [330, 1812],
        water: { left: 180, top: 1806, right: 1740, bottom: 1890 },
        upstream: [[1230, 1690], [1190, 1610]],
        gate: [1230, 1806],
      },
    },
    pace: 1,
  },
  tall: {
    width: 780,
    height: 2930,
    river: [
      [387, 1850, 392, 1850], [412, 1862, 424, 1859], [448, 1880, 470, 1876], [440, 1904, 476, 1906],
      [372, 1924, 420, 1936], [300, 1950, 362, 1966], [272, 1992, 346, 2004], [300, 2048, 396, 2040],
      [346, 2100, 470, 2072], [360, 2160, 524, 2130], [330, 2240, 552, 2210], [280, 2360, 570, 2340],
    ],
    streams: [
      { color: water.pale, phase: 2, point: 0.6, course: [[-60, 2290, 12], [60, 2264, 15], [200, 2260, 12], [320, 2286, 4]] },
      { color: water.pale, phase: 5, point: 0.7, course: [[840, 2286, 12], [740, 2316, 14], [620, 2326, 4]] },
      { color: water.mid, phase: 3, point: 0.7, course: [[-60, 2430, 20], [140, 2404, 26], [360, 2426, 18], [520, 2448, 4]] },
      { color: water.mid, phase: 6, point: 0.7, course: [[840, 2456, 20], [660, 2478, 22], [440, 2496, 4]] },
      { color: water.current, phase: 1, swell: 0.3, point: 0.5, course: [[120, 2510, 4], [330, 2522, 7], [560, 2540, 3]] },
      // From here on they wind around the footer's words, so that those stay on deep water.
      { color: water.mid, phase: 8, point: 0.7, course: [[-60, 2592, 18], [60, 2584, 20], [190, 2600, 10], [270, 2610, 3]] },
      { color: water.mid, phase: 4, point: 0.7, course: [[840, 2596, 18], [720, 2612, 20], [600, 2630, 10], [520, 2632, 3]] },
      { color: water.mid, phase: 7, point: 0.6, course: [[-60, 2826, 14], [120, 2834, 18], [330, 2850, 15], [560, 2850, 8], [700, 2840, 3]] },
      { color: water.mid, phase: 9, point: 0.65, course: [[840, 2892, 22], [620, 2908, 26], [360, 2898, 16], [180, 2888, 4]] },
    ],
    light: {
      counts: [44, 64, 34, 20],
      path: { x: 480, from: 2270, to: 2490, spread: 92, lean: 50, growth: 42 },
      around: [2300, 2510],
      quietFrom: 2530,
      longest: 46,
      quietSize: 0.7,
      stars: [
        [392, 2060, 9], [440, 2160, 13], [486, 2270, 17], [402, 2368, 20], [560, 2400, 15],
        [640, 2444, 17], [250, 2444, 13], [60, 2332, 12], [700, 2346, 11], [336, 2480, 12],
      ],
    },
    blossoms: [
      [404, 2448, 11, 0.3], [600, 2486, 13, -0.4], [64, 2484, 12, 0.9],
      [664, 2784, 13, 0.2], [176, 2800, 11, -0.7], [330, 2872, 14, 0.5],
    ],
    homes: {
      hawk: { home: [150, 1950], sky: { left: 96, top: 1890, right: 400, bottom: 2060 }, perches: [[250, 2166]] },
      falcon: { home: [620, 1940], sky: { left: 390, top: 1890, right: 690, bottom: 2060 }, perches: [[690, 1800]] },
      cougar: {
        home: [668, 2254],
        meadow: [[600, 2090], [680, 2080], [690, 2150], [640, 2150]],
        shore: [[660, 2254], [684, 2250]],
        gate: [660, 2170],
      },
      beaver: {
        home: [150, 2374],
        water: { left: 120, top: 2362, right: 650, bottom: 2440 },
        upstream: [[440, 2280], [424, 2210]],
        gate: [440, 2362],
      },
    },
    pace: 0.62,
  },
};
