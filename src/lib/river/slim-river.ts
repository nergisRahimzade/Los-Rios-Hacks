import { bank } from "./colors";
import { drawRiver, River, type RiverLook } from "./river";
import { fill, inside, type Canvas, type Point } from "./shapes";
import { floatWords } from "./words";

/** Height of the drawing, with the sand below the water. The words need about 80 of it. */
export const SLIM_HEIGHT = 112;

const wave = (x: number) => 72 + 8 * Math.sin(x * 0.0062 + 0.4) + 3 * Math.sin(x * 0.017);

/** Everything above the water's lower edge, moved down by `drop`. */
function above(width: number, drop: number, rough: number) {
  const points: Point[] = [[-20, -30]];
  for (let x = -20; x <= width + 26; x += 6) {
    points.push([x, wave(x) + drop + rough * (Math.sin(x * 0.043) + 0.6 * Math.sin(x * 0.101))]);
  }
  points.push([width + 26, -30]);
  return points;
}

/** A shape whose far side from the sun lies in shade */
function drawLit(c: Canvas, points: Point[], lit: string, shade: string, depth: number) {
  fill(c, points, lit);
  inside(c, points, () => {
    c.translate(-depth * 0.54, depth * 0.84);
    fill(c, points, shade);
  });
}

function drawPeak(c: Canvas, [x, top]: Point, left: number, right: number, base: number) {
  const height = base - top;
  const outline: Point[] = [
    [left, base],
    [left + (x - left) * 0.5, base - height * 0.55],
    [x, top],
    [x + (right - x) * 0.45, top + height * 0.45],
    [right, base],
  ];
  drawLit(c, outline, "#dcbab7", "#a590ad", height * 0.22);
  inside(c, outline, () => {
    fill(
      c,
      [
        [x - 30, top - 4],
        [x - 30, top + height * 0.42],
        [x - 10, top + height * 0.34],
        [x - 5, top + height * 0.5],
        [x + 2, top + height * 0.34],
        [x + 20, top + height * 0.4],
        [x + 20, top - 4],
      ],
      "#fdf3ea",
    );
    fill(
      c,
      [
        [x, top - 3],
        [x + 4, top + height * 0.4],
        [x + 1, top + height * 0.6],
        [x + 6, base + 3],
        [right + 20, base + 3],
        [right + 20, top],
      ],
      "#8f82b6",
    );
  });
}

function drawMountains(c: Canvas) {
  fill(c, [[0, -9], [232, -9], [150, 62], [90, 64], [0, 130]], "#dcafbd");
  const sunrise = Array.from({ length: 31 }, (_, i): Point => {
    const angle = Math.PI * (1 + i / 30);
    return [84 + Math.cos(angle) * 92, 62 + Math.sin(angle) * 66];
  });
  fill(c, sunrise, "#f6d2b0");
  drawLit(c, [[56, 64], [72, 34], [84, 42], [96, 32], [112, 64]], "#e0b9b5", "#a98eaa", 7);
  drawPeak(c, [110, 20], 88, 146, 62);
  drawPeak(c, [56, 12], 14, 84, 62);
  fill(c, [[-20, 66], [40, 60], [90, 59], [106, 78], [150, 93], [-20, 140]], "#d6c7a2");
}

/** The slim river that stays at the top of the page, `width` units wide. Its mountains are the way home. */
export function layOutSlimRiver(c: Canvas, width: number, links: string[]) {
  const banks = [
    [94, 58, 82, 60],
    [104, 52, 94, 74],
    [126, 36, 118, wave(118)],
    [170, 8, 164, wave(164)],
    [230, -16, 228, wave(228)],
  ];
  for (let x = 300; x <= width + 60; x += 60) banks.push([x, -26, x, wave(x)]);
  const river = new River(banks);
  const end = river.length;
  const look: RiverLook = {
    sand: 0.01,
    ribbons: [
      {
        color: "deep",
        from: 0,
        to: end,
        across: [[0, 0.5], [end * 0.1, 0.62], [end * 0.35, 0.58], [end * 0.6, 0.66], [end * 0.85, 0.58], [end, 0.62]],
        half: [[0, 0.1], [end * 0.1, 0.15], [end * 0.4, 0.19], [end * 0.65, 0.14], [end, 0.19]],
        phase: 1,
      },
      {
        color: "pale",
        from: 0,
        to: end,
        across: 1,
        half: [[0, 0.05], [end * 0.12, 0.1], [end * 0.3, 0.05], [end * 0.5, 0.11], [end * 0.75, 0.05], [end, 0.11]],
        phase: 3,
      },
    ],
  };

  const short = links.length < 3;
  const words = floatWords(c, links, {
    river,
    across: ({ left, right }) => {
      const middle = (wave(left[0]) - 7) * 0.5 + 1;
      return Math.max(0.3, Math.min(0.8, (middle - left[1]) / (right[1] - left[1])));
    },
    from: short ? 160 : 178,
    to: width - (short ? 4 : 14),
    size: () => (short ? 23 : width < 1240 ? 18.5 : 20),
    sway: 0.62,
  });

  function drawBackground(c: Canvas) {
    fill(c, above(width, 23, 2.6), bank.shade);
    fill(c, above(width, 19, 2.2), bank.lit);
    inside(c, above(width, 7, 0), () => drawMountains(c));
    drawRiver(c, river, look, 0);
  }

  return { words, drawBackground };
}
