import { fields } from "@/lib/meadow/layout";
import { water } from "./colors";
import { TALL } from "./forest-river";
import { drawCurrents, waterline, type Ribbon, type River } from "./river";
import { singleRiver, type StripLayout, type StripLayouts } from "./river-strip";
import { fill, spline, type Point } from "./shapes";
import { Stream } from "./stream";

/*
 * The water of the Sponsor us page, the hacker portal, the application and the sign-in screens. It lies below the
 * pictures in public/images/dawn, which have holes for it, so the canvas only draws what is inside the water.
 */

/** A pale and a deep ribbon that follow a whole river */
const calm = ({ length }: River, swell: number): Ribbon[] => [
  { color: "pale", from: 0, to: length, across: 0.2, half: 0.08, swell, phase: 4 },
  { color: "deep", from: 0, to: length, across: 0.54, half: 0.2, swell, phase: 2, line: [length * 0.55, length * 0.9] },
];

/** `top` is where the strip starts in the picture. */
const winding = (width: number, height: number, top: number, swell: number, banks: number[][]): StripLayout => ({
  width,
  height,
  layOut: singleRiver(
    banks.map(([ax, ay, bx, by]) => [ax, ay - top, bx, by - top]),
    (c, river, time) => {
      // The sand in the picture covers its uppermost edge.
      fill(c, waterline(river, 5), water.mid);
      drawCurrents(c, river, calm(river, swell), time);
    },
  ),
});

/** From the mountains to the ledge. In tall windows, only its far end is in the first picture. */
export const valleyRiver: StripLayouts = {
  wide: winding(1920, 470, 540, 2, [
    [1396, 560, 1404, 560], [1424, 582, 1446, 576], [1496, 606, 1540, 598], [1510, 634, 1586, 640],
    [1410, 664, 1490, 690], [1250, 694, 1318, 742], [1100, 728, 1160, 802], [930, 764, 970, 868],
    [720, 792, 740, 930], [480, 806, 484, 970], [220, 808, 216, 990], [-90, 796, -90, 996],
  ]),
  narrow: winding(780, 90, 396, 1, [
    [497, 403, 503, 403], [520, 418, 540, 414], [590, 432, 620, 424], [680, 452, 700, 436], [860, 476, 860, 446],
  ]),
  narrowWindows: TALL,
};

const nearBank = winding(780, 260, 0, 0, [
  [860, 50, 860, 184], [640, 68, 650, 210], [400, 108, 420, 238], [180, 124, 190, 246], [-80, 116, -80, 244],
]);

/** The same river as it comes back past the sign, in tall windows only */
export const valleyFootRiver: StripLayouts = { wide: nearBank, narrow: nearBank, narrowWindows: TALL };

/** Where the deep part of the wide water begins, across the picture */
const deepEdge: Record<"wide" | "tall", Point[]> = {
  wide: [
    [-80, 60], [200, 20], [470, 0], [760, 22], [960, 60], [1240, 86], [1500, 60], [1790, 30], [2000, 10],
  ],
  tall: [[-80, 26], [100, 0], [260, 6], [420, 32], [600, 46], [740, 28], [860, 6]],
};

/** The shore, counted from the top of the strip that is only as high as the water */
const shoreEdge: Record<"wide" | "tall", Point[]> = {
  wide: [
    [-80, 80], [140, 44], [380, 12], [600, 14], [800, 44], [1000, 80], [1240, 106], [1500, 80], [1700, 50], [1880, 46],
    [2000, 30],
  ],
  tall: [
    [-80, 40], [60, 16], [200, 10], [330, 36], [470, 60], [600, 54], [720, 30], [860, 20],
  ],
};

type WideWater = {
  height: number;
  /** Where the deep part begins, counted from the top of the strip */
  deepFrom: number;
  /** The same currents run at the end of the home page. This is how much lower they lie there. */
  higher: number;
  /** A river that ends in this water. Without one, the water starts at the shore, and the page shows above it. */
  river?: number[][];
};

/** The wide water at the foot of a page. The footer lies in it, as on the home page. */
function wideWater(windows: "wide" | "tall", { height, deepFrom, higher, river }: WideWater): StripLayout {
  const { width, streams } = fields[windows];
  return {
    width,
    height,
    layOut: (stretch) => {
      const bands = streams.map(
        ({ course, ...look }) => new Stream(course.map(([x, y, half]) => [x * stretch, y - higher, half]), look),
      );
      const edge = spline(deepEdge[windows], 18);
      const right = (width + 80) * stretch;
      // The sand in the picture covers its uppermost edge.
      const shore = spline(shoreEdge[windows], 18).map(([x, y]): Point => [x * stretch, y - 8]);
      const drawMouth =
        river &&
        singleRiver(river, (c, course, time) => {
          const { length } = course;
          const deepHalf: [number, number][] = [[length * 0.7, 0.2], [length, 0.34]];
          const ribbons: Ribbon[] = [
            { color: "deep", from: 0, to: length, across: 0.52, half: deepHalf, swell: 2, phase: 2 },
            { color: "pale", from: 0, to: length * 0.9, across: 0.18, half: 0.06, swell: 2, point: 1.6, phase: 4 },
          ];
          drawCurrents(c, course, ribbons, time);
        })(stretch);

      return (c, time) => {
        if (drawMouth) {
          fill(c, [[0, 0], [right, 0], [right, height], [0, height]], water.mid);
          drawMouth(c, time);
        } else {
          fill(c, [...shore, [right, height + 60], [-80, height + 60]], water.mid);
        }
        const deep = edge.map(([x, y]): Point => {
          const sway = 5 * Math.sin(x * 0.006 - time * 0.6) + 2.5 * Math.sin(x * 0.015 - time * 0.9);
          return [x * stretch, y + deepFrom + sway];
        });
        fill(c, [...deep, [right, height + 60], [-80, height + 60]], water.deep);
        for (const band of bands) band.draw(c, time);
      };
    },
  };
}

/** Below the flower fields around the sponsor form and the application */
export const shoreWater: StripLayouts = {
  wide: wideWater("wide", { height: 510, deepFrom: 110, higher: 1660 }),
  narrow: wideWater("tall", { height: 620, deepFrom: 94, higher: 2196 }),
  narrowWindows: TALL,
};

/** Behind the hacker portal and the sign-in screens. On wide windows a river comes down from the mountains. */
export const dawnWater: StripLayouts = {
  wide: wideWater("wide", {
    height: 950,
    deepFrom: 550,
    higher: 1220,
    river: [
      [1587, 12, 1593, 12], [1618, 28, 1636, 23], [1676, 46, 1708, 40], [1690, 72, 1744, 74], [1620, 98, 1688, 112],
      [1556, 136, 1640, 152], [1560, 184, 1670, 190], [1610, 238, 1750, 230], [1640, 300, 1830, 284],
      [1620, 370, 1860, 360], [1560, 440, 1850, 460], [1500, 530, 1830, 540], [1420, 620, 1860, 620],
    ],
  }),
  narrow: wideWater("tall", { height: 530, deepFrom: 94, higher: 2196 }),
  narrowWindows: TALL,
};
