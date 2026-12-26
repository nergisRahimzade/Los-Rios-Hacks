import { bed, water } from "./colors";
import { Stream, type Course } from "./stream";
import { brush, fill, spline, type Canvas, type Point } from "./shapes";
import { WaterPlants } from "./water-plants";

/**
 * The river under the beaver, seen from the side. Heights count down from the surface. One current sweeps down
 * from the surface, winds back behind the college logos, and turns again into the wave that carries the sponsors' title.
 * Below the title only the last part keeps its place, counted up from the bed, so that any number of sponsors fits.
 */
export type Depths = {
  /** Size of the picture. The height is for the sample sponsors. */
  width: number;
  height: number;
  /** The sunlit band below the surface */
  light: Course;
  /** Where the deep water starts */
  edge: Point[];
  /** The way back behind the logos, and its sunlit side */
  back: Course;
  backLight: Course;
  /** The wave: it dips under the title's first word and goes on behind its last letter. */
  waveIn: Course;
  waveOut: Course;
  /** The one slim, darker line that every river has */
  line: Point[];
  /** A quiet band behind the sponsors, and one more that counts up from the bed */
  quiet: Course;
  low: Course;
  /** The plants of the sketch: where its left edge is, and how much it grows */
  plants: { left: number; across: number; up: number; size: number };
};

export const depths: Record<"wide" | "tall", Depths> = {
  wide: {
    width: 1920,
    height: 2285,
    light: [[-60, 122, 46], [160, 165, 54], [430, 232, 48], [760, 272, 42], [1100, 262, 34], [1430, 212, 24], [1760, 150, 12], [1990, 118, 4]],
    edge: [[-60, 262], [160, 304], [420, 358], [720, 386], [1060, 370], [1420, 300], [1720, 215], [1980, 140]],
    back: [[1990, 255, 50], [1760, 312, 72], [1450, 370, 76], [1080, 394, 62], [720, 386, 46], [420, 412, 32], [180, 478, 18], [60, 520, 8]],
    backLight: [[1990, 290, 14], [1780, 365, 22], [1480, 427, 20], [1150, 447, 11], [960, 440, 4]],
    waveIn: [[-56, 693, 27], [0, 662, 27], [99, 603, 29], [215, 564, 30], [316, 556, 30], [409, 573, 29], [502, 629, 26], [595, 682, 22], [704, 704, 19], [812, 691, 13], [930, 660, 5]],
    waveOut: [[1481, 564, 5], [1525, 533, 14], [1571, 514, 24], [1621, 521, 30], [1700, 539, 32], [1757, 564, 30], [1843, 564, 29], [1990, 527, 27]],
    line: [[-20, 795], [110, 729], [260, 701], [420, 725], [560, 779], [700, 795]],
    quiet: [[-60, 1110, 54], [180, 1080, 66], [420, 1130, 48], [640, 1220, 22], [760, 1270, 6]],
    low: [[1990, -900, 44], [1760, -840, 62], [1500, -740, 46], [1290, -690, 20], [1160, -690, 5]],
    plants: { left: -9.5, across: 1.55, up: 1.42, size: 1.4 },
  },
  tall: {
    width: 780,
    height: 2420,
    light: [[-40, 88, 34], [90, 132, 40], [230, 192, 35], [390, 222, 30], [540, 210, 22], [690, 168, 12], [810, 128, 5]],
    edge: [[-40, 190], [100, 232], [260, 284], [420, 308], [600, 282], [820, 196]],
    back: [[820, 205, 34], [700, 255, 50], [560, 296, 48], [380, 316, 36], [200, 332, 22], [30, 392, 6]],
    backLight: [[820, 232, 9], [710, 292, 14], [570, 340, 12], [410, 354, 4]],
    waveIn: [[-40, 543, 28], [60, 498, 32], [170, 548, 30], [300, 604, 24], [440, 616, 16], [560, 592, 5]],
    waveOut: [[744, 480, 3], [772, 456, 12], [804, 442, 20], [850, 440, 24]],
    line: [[-20, 648], [70, 598], [180, 648], [320, 708], [420, 722]],
    quiet: [[-40, 1125, 44], [90, 1115, 52], [230, 1165, 34], [380, 1225, 6]],
    low: [[820, -1020, 44], [680, -960, 54], [520, -890, 30], [380, -870, 5]],
    plants: { left: -0.3, across: 0.625, up: 1.2, size: 0.82 },
  },
};

/** The foot of the plants, up from the end of the picture, and the height of the sketch that stands there */
const FOOT = 60;
const SKETCH_BED = 775;

/** How much of the picture above its end the bed and the plants take */
export const BED = 480;

/** Each band has a wider one in the river's middle blue just below it. */
const under = (course: Course): Course => course.map(([x, y, half]) => [x, y + half * 1.375, half * 1.5625]);

export class DeepRiver {
  private readonly light: Stream;
  private readonly deep: Point[];
  private readonly streams: Stream[];
  /** The streams with slivers in them, and the colors of those */
  private readonly drifting: [Stream, string[]][];
  private readonly plants: WaterPlants;

  constructor(private readonly layout: Depths, private readonly height: number) {
    const { light, edge, back, backLight, waveIn, waveOut, quiet, low, plants } = layout;
    this.light = new Stream(light, { color: water.pale, phase: 1, point: 0.7 });
    this.deep = spline(edge, 14) as Point[];
    const winding = new Stream(back, { color: water.mid, phase: 3, point: 0.7 });
    const wave = new Stream(waveIn, { color: water.pale, phase: 1, point: 0.35 });
    const waveOn = new Stream(waveOut, { color: water.pale, phase: 4, swell: 0.3 });
    this.streams = [
      winding,
      new Stream(backLight, { color: water.pale, phase: 5, point: 0.7 }),
      new Stream(under(waveIn), { color: water.mid, phase: 3, point: 0.35 }),
      new Stream(under(waveOut), { color: water.mid, phase: 2, swell: 0.3 }),
      wave,
      waveOn,
      new Stream(quiet, { color: water.mid, phase: 2, point: 0.7 }),
      new Stream(low.map(([x, y, half]) => [x, y + height, half]), { color: water.mid, phase: 6, point: 0.7 }),
    ];
    this.drifting = [
      [this.light, [water.mid, water.foam]],
      [winding, [water.pale, water.deep]],
      [wave, [water.mid, water.foam]],
      [waveOn, [water.mid, water.foam]],
    ];
    const { left, across, up, size } = plants;
    this.plants = new WaterPlants((x, y) => [left + x * across, height - FOOT + (y - SKETCH_BED) * up], size);
  }

  /** `time` is in seconds, and `run` is how far the slivers have come, in units. Only what lies between the two heights needs to show. */
  draw(c: Canvas, time: number, run: number, from = 0, to = this.height) {
    const { width, line } = this.layout;
    const { deep, light, height } = this;
    const shows = ({ top, bottom }: { top: number; bottom: number }) => bottom > from && top < to;
    fill(c, [[0, from], [width, from], [width, to], [0, to]], water.mid);
    if (shows(light)) light.draw(c, time);
    const rolling = deep.map(([x, y], i): Point => [x, y + 6 * Math.sin(i * 0.11 - time * 0.7)]);
    fill(c, [...rolling, [width + 60, Math.max(to, 800)], [-60, Math.max(to, 800)]], water.deep);
    for (const stream of this.streams) if (shows(stream)) stream.draw(c, time);
    for (const [stream, colors] of this.drifting) if (shows(stream)) stream.drawSlivers(c, run, colors);
    brush(c, line, 5, water.current, 0.3, 0.6);
    if (to > height - BED) {
      const sand = Array.from({ length: 25 }, (_, i): Point => {
        const x = -20 + ((width + 40) * i) / 24;
        return [x, height - 118 + 11 * Math.sin(i * 0.55 + 2) + 5 * Math.sin(i * 1.3 + 4)];
      });
      fill(c, [...sand, [width + 20, height + 20], [-20, height + 20]], bed.shade);
      this.plants.draw(c, time);
    }
  }
}
