import { water } from "./colors";
import { forestRiver } from "./forest-river";
import { River, SAND, drawBanks, drawRibbon, sandline, waterline, type Ribbon } from "./river";
import { fill, inside, smooth, type Canvas, type Point } from "./shapes";

/**
 * The river between FAQ and Schedule. It comes out of Get involved's river, narrow and far away, and widens
 * toward the viewer. Its heights count from the line where the sections meet down to the surface, below the
 * bushes, where the river is cut open.
 */
export type Meadow = {
  /** Size of the picture. Everything here uses its units. */
  width: number;
  height: number;
  /** When the text needs more room, the picture stretches between its `top` and its `bottom`, which keep their heights. */
  top: number;
  bottom: number;
  /** Pairs of points from the mouth to the end: right x, y, left x, y */
  banks: number[][];
  /** Width of the sand along the banks */
  sand: number;
  beaver: { x: number; y: number; size: number };
};

/** How far the mouth of the river reaches into the section above */
export const MOUTH = 110;

export const meadows: Record<"wide" | "tall", Meadow> = {
  wide: {
    width: 1920,
    height: 2186,
    top: 410,
    bottom: 886,
    banks: [
      [1052, -95, 872, -84], [1044, 10, 868, 10], [1064, 190, 872, 190], [1086, 410, 850, 410], [1092, 630, 836, 630],
      [1112, 850, 812, 850], [1138, 1070, 784, 1070], [1194, 1270, 732, 1270], [1330, 1450, 600, 1450], [1540, 1610, 392, 1610],
      [1800, 1790, 130, 1790], [2040, 2170, -110, 2170],
    ],
    sand: 1.3,
    beaver: { x: 956, y: 1600, size: 1 },
  },
  tall: {
    width: 780,
    height: 4600,
    top: 420,
    bottom: 900,
    banks: [
      [764, -93, 640, -86], [758, 20, 638, 20], [752, 240, 632, 240], [764, 700, 642, 700], [752, 1250, 630, 1250],
      [764, 1850, 642, 1850], [752, 2450, 630, 2450], [764, 3000, 640, 3000], [756, 3500, 626, 3500], [766, 3720, 600, 3720],
      [800, 3860, 430, 3860], [850, 3990, 180, 3990], [910, 4130, -60, 4130], [1000, 4570, -190, 4570],
    ],
    sand: 1.1,
    beaver: { x: 390, y: 4110, size: 0.78 },
  },
};

/** Where a height of the picture ends up when the picture is `height` units high */
export function stretched({ height: normal, top, bottom }: Meadow, height: number) {
  const middle = normal - top - bottom;
  return (y: number) =>
    y <= top ? y
    : y >= normal - bottom ? y + height - normal
    : top + ((y - top) * (height - top - bottom)) / middle;
}

/** A place in the river: how far down from its mouth, in units, and how far across from the right bank (0) to the left one (1) */
type Spot = (distance: number, across: number) => Point;

/** A sliver of color that drifts down the river. Its sizes are in units. */
type Sliver = { start: number; length: number; across: number; half: number; color: string };

/** Uneven on purpose, but the same every time */
const uneven = (i: number, step: number) => (i * step) % 1;

/** Units between one sliver and the next */
const GAP = 78;

export class WideningRiver {
  readonly river: River;
  private readonly ribbons: Ribbon[];
  private readonly slivers: Sliver[];
  /** Units from the mouth to every slice */
  private readonly distances: number[] = [];
  private readonly above: Point[];
  /** The slivers run out between these distances, where the pond around the beaver begins. */
  private readonly pond: [from: number, to: number];

  constructor(readonly meadow: Meadow, height: number) {
    const move = stretched(meadow, height);
    this.river = new River(meadow.banks);
    let distance = 0;
    let before: Point | null = null;
    for (const slice of this.river.slices) {
      slice.left = [slice.left[0], move(slice.left[1])];
      slice.right = [slice.right[0], move(slice.right[1])];
      const middle = this.river.onSlice(slice, 0.5);
      if (before) distance += Math.hypot(middle[0] - before[0], middle[1] - before[1]);
      this.distances.push(distance);
      before = middle;
    }

    const { y, size } = meadow.beaver;
    this.pond = [this.distanceTo(move(y) - 60 * size), this.distanceTo(move(y) + 190 * size)];

    const end = this.river.length;
    this.ribbons = [
      {
        color: "deep", from: 0.12, to: end, phase: 2, swell: 0.7,
        across: [[0, 0.5], [2, 0.52], [4, 0.47], [end, 0.5]],
        half: [[0, 0.13], [2, 0.2], [end * 0.6, 0.23], [end, 0.3]],
      },
      { color: "pale", from: 0.3, to: end, phase: 4, swell: 0.5, across: 0, half: [[0, 0.09], [2, 0.12], [4, 0.08], [end, 0.1]] },
      { color: "pale", from: 0.3, to: end, phase: 1, swell: 0.5, across: 1, half: [[0, 0.07], [2, 0.09], [4, 0.11], [end, 0.08]] },
    ];
    this.slivers = Array.from({ length: Math.ceil((distance + 500) / GAP) }, (_, i) => ({
      start: i * GAP,
      length: 150 + 240 * uneven(i, 0.5698),
      across: 0.14 + 0.72 * uneven(i, 0.618),
      half: 3.2 + 4 * uneven(i, 0.8192),
      color: [water.pale, water.mid, water.pale, water.deep, water.mid][i % 5],
    }));

    // The river of Get involved lies above the line where the sections meet.
    const { banks, height: stripHeight } = meadow === meadows.tall ? forestRiver.narrow : forestRiver.wide;
    const upper = new River(banks.map(([ax, ay, bx, by]) => [ax, ay - stripHeight, bx, by - stripHeight]));
    this.above = sandline(upper, SAND.lit * 1.6);
  }

  get distance() {
    return this.distances[this.distances.length - 1];
  }

  at: Spot = (distance, across) => {
    const { distances, river } = this;
    let low = 0;
    let high = distances.length - 1;
    const target = Math.max(0, Math.min(this.distance, distance));
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (distances[middle] <= target) low = middle;
      else high = middle;
    }
    const t = (target - distances[low]) / (distances[high] - distances[low] || 1);
    const [[ax, ay], [bx, by]] = [river.onSlice(river.slices[low], across), river.onSlice(river.slices[high], across)];
    return [ax + (bx - ax) * t, ay + (by - ay) * t];
  };

  /** How far down the river its middle passes a height */
  distanceTo(y: number) {
    let i = 0;
    const { slices } = this.river;
    while (i < slices.length - 1 && this.river.onSlice(slices[i], 0.5)[1] < y) i++;
    return this.distances[i];
  }

  /** `time` is in seconds, and `run` is how far the slivers have come, in units. Only what lies between the two heights needs to show. */
  draw(c: Canvas, time: number, run: number, from = -Infinity, to = Infinity) {
    const { river, meadow, above } = this;
    c.save();
    c.beginPath();
    c.rect(-meadow.width, -4 * MOUTH, 3 * meadow.width, 1e5);
    above.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.clip("evenodd");
    drawBanks(c, river, { ribbons: [], sand: meadow.sand });
    c.restore();
    const edge = waterline(river);
    fill(c, edge, water.mid);
    inside(c, edge, () => {
      for (const ribbon of this.ribbons) drawRibbon(c, river, ribbon, time);
      const round = this.slivers.length * GAP;
      for (const sliver of this.slivers) this.drawSliver(c, sliver, ((sliver.start + run) % round) - 450, from, to);
    });
  }

  /** It grows as the river widens. */
  private drawSliver(c: Canvas, { length, across, half, color }: Sliver, start: number, from: number, to: number) {
    if (start + length * 2 < 0 || start > this.distance) return;
    const [[ax, y], [bx]] = [this.at(start, 0), this.at(start, 1)];
    if (y > to || y + length * 3 < from) return;
    const width = Math.abs(ax - bx);
    const size = Math.min(2.4, Math.sqrt(width / 220));
    const reach = (half * size) / width;
    const right: Point[] = [];
    const left: Point[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const distance = start + length * size * t;
      if (distance < 60 || distance > this.pond[1]) continue;
      const calm = Math.max(0, (distance - this.pond[0]) / (this.pond[1] - this.pond[0]));
      const thick = reach * Math.sin(Math.PI * t) ** 0.8 * (1 - calm) * smooth((distance - 60) / 160);
      right.push(this.at(distance, across - thick));
      left.push(this.at(distance, across + thick));
    }
    if (right.length > 2) fill(c, [...right, ...left.reverse()], color);
  }
}
