import { droplets, drawHanging, type DropletName, type DropletText } from "./droplets";
import { arrivalAt, drawCourse, drawThrown, frontAt, openingTimes, type Course, type Stone } from "./opening";
import { River, type RiverLook } from "./river";
import { easeOut, fill, spline, type Canvas, type Point } from "./shapes";
import { floatWords, type FloatingWord, type LinkState } from "./words";

/** Parts of the still scenery, from back to front. The water is drawn between them. */
export type LayerName = "land" | "shore" | "bank" | "near" | "pondLife" | "leaves";
export type Layer = { src: string; x: number; y: number; width: number; height: number };

type CourseLayout = { banks: number[][]; look: RiverLook; stones?: Stone[] };

/** One arrangement of the hero, in units of its own. */
export type SceneLayout = {
  width: number;
  height: number;
  upper: CourseLayout;
  lower: CourseLayout;
  /** Fills from the lower river at the given spot. */
  pond: CourseLayout & { inlet: [x: number, y: number] };
  /** Where the menu floats on the upper river, across it and from left to right */
  menu: { across: (x: number) => number; from: number; to: number; size: (part: number) => number };
  /** Where the single word Menu floats when the links don't fit */
  shortMenu: { from: number; to: number; size: number };
  droplets: Record<DropletName, { x: number; y: number; scale: number }>;
  layers: Record<LayerName, Layer>;
};

/** Pictures by layer, ready to draw. */
export type Scenery = Record<LayerName, CanvasImageSource>;

export type Moment = {
  /** Seconds the water has been flowing */
  time: number;
  /** Seconds into the opening, or null once the rivers are full */
  opening: number | null;
  text: DropletText;
  linkState: (name: string) => LinkState;
};

/** How far down the window reaches, which can be past the picture. `height` counts the space under a phone's toolbar. */
export type Reach = { floor: number; height: number };

/** The edge of the near ground, where the window shows more than the picture */
const NEAR_GROUND: Point[] = [[-60, -26], [260, -52], [620, -14], [980, -40], [1360, -58], [1700, -24], [1980, -46]];

/** How long a droplet takes to come to rest in the air, in seconds. After this it only sways. */
const LANDING = 0.4;

/** Seconds from the authored start of a river to its end */
const seconds = { upper: 1.62, lower: 1.81, pond: 0.73 };

export class Scene {
  readonly words: FloatingWord[];
  /** Width of the scene in its own units. Wide screens stretch the land and rivers, not the lettering. */
  readonly width: number;
  private readonly upper: Course;
  private readonly lower: Course;
  private readonly pond: Course;
  private readonly wordTimes: number[];
  private readonly dropletTimes: Record<DropletName, number>;
  /** Seconds into the opening when all the droplets hang in their places */
  readonly landed: number;

  constructor(
    c: Canvas,
    readonly layout: SceneLayout,
    private readonly stretch: number,
    links: string[],
    /** Size of the word Menu, used when it's the only link */
    menuSize: number,
  ) {
    const { upper, lower, pond, menu, shortMenu } = layout;
    this.width = layout.width * stretch;
    const course = ({ banks, look, stones = [] }: CourseLayout) => ({
      river: new River(banks.map(([ax, ay, bx, by]) => [ax * stretch, ay, bx * stretch, by])),
      look,
      stones,
    });
    this.upper = { ...course(upper), shadedBank: 0, phase: 1, start: openingTimes.dry, seconds: seconds.upper };
    this.lower = {
      ...course(lower),
      shadedBank: 1,
      phase: 3,
      start: openingTimes.dry + 0.08,
      seconds: seconds.lower,
    };
    const [inletX, inletY] = pond.inlet;
    this.pond = {
      ...course(pond),
      shadedBank: 0,
      phase: 5,
      calm: true,
      start: arrivalAt(this.lower, this.lower.river.nearest(inletX * stretch, inletY) + 0.25),
      seconds: seconds.pond,
    };

    const short = links.length === 1;
    const { from, to } = short ? shortMenu : menu;
    this.words = floatWords(c, links, {
      river: this.upper.river,
      across: ({ left, right }) => menu.across((left[0] + right[0]) / 2 / stretch),
      from: from * stretch,
      to: to * stretch,
      size: short ? () => Math.max(shortMenu.size, menuSize) : menu.size,
      sway: 1,
    });

    // A word surfaces once the deep current has reached it, and a droplet leaves just behind the front.
    this.wordTimes = this.words.map(({ center }) =>
      arrivalAt(this.upper, this.upper.river.nearest(center.x, center.y) + 1.15),
    );
    const leaves = (name: DropletName, wait: number) => {
      const { x, y } = layout.droplets[name];
      return arrivalAt(this.lower, this.lower.river.nearest(x * stretch, y) + 1) + wait;
    };
    this.dropletTimes = {
      countdown: leaves("countdown", 0),
      applyBy: leaves("applyBy", 0.04),
      apply: leaves("apply", 0.08),
    };
    this.landed = Math.max(...Object.values(this.dropletTimes)) + LANDING;
  }

  /** The box around a droplet, for its button. */
  dropletBox = (name: DropletName) => {
    const { x, y, scale } = this.layout.droplets[name];
    const { outline, splash } = droplets[name];
    const xs = outline.map((point) => point[0]);
    const ys = outline.map((point) => point[1]);
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    return {
      x: x * this.stretch + (left - splash[0]) * scale,
      y: y + (top - splash[1]) * scale,
      width: (Math.max(...xs) - left) * scale,
      height: (Math.max(...ys) - top) * scale,
    };
  };

  /** Ground in front of the picture, down to the bottom of the window */
  drawGround(c: Canvas, { floor, height }: Reach) {
    const bottom = this.layout.height;
    if (floor < bottom + 1) return;
    const edge = spline(NEAR_GROUND, 12).map(([x, y]): Point => [x * this.stretch, bottom + y]);
    fill(c, [...edge, [this.width + 100, height + 900], [-100, height + 900]], "#48708a");
  }

  draw(c: Canvas, scenery: Scenery, moment: Moment, reach: Reach) {
    const { time, opening, linkState } = moment;
    const drawLayer = (name: LayerName, down = 0) => {
      const { x, y, width, height } = this.layout.layers[name];
      c.drawImage(scenery[name], x * this.stretch, y + down, width * this.stretch, height);
    };

    drawLayer("land");
    drawCourse(c, this.upper, time, opening);
    drawLayer("shore");
    drawCourse(c, this.lower, time, opening);
    this.words.forEach((word, i) => {
      const state = linkState(word.text);
      word.float(time, easeOut(state.rest), opening === null ? null : opening - this.wordTimes[i]);
      word.draw(c, state);
    });
    drawLayer("bank");
    drawCourse(c, this.pond, time, opening);
    drawLayer("near");
    if (opening === null || frontAt(this.pond, opening) > this.pond.river.length * 0.8) drawLayer("pondLife");
    this.drawGround(c, reach);
    this.drawDroplet(c, "applyBy", moment);
    this.drawDroplet(c, "countdown", moment);
    drawLayer("leaves", reach.floor - this.layout.height);
    this.drawDroplet(c, "apply", moment);
  }

  private drawDroplet(c: Canvas, name: DropletName, { time, opening, text, linkState }: Moment) {
    const droplet = droplets[name];
    const { x, y, scale } = this.layout.droplets[name];
    c.save();
    c.translate(x * this.stretch, y);
    c.scale(scale, scale);
    c.translate(-droplet.splash[0], -droplet.splash[1]);
    if (opening === null) drawHanging(c, droplet, text, linkState(name), time);
    else drawThrown(c, droplet, text, linkState(name), time, opening - this.dropletTimes[name]);
    c.restore();
  }
}
