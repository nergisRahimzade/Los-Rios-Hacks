import { mixed } from "@/lib/falcon/ink";
import { TALL } from "@/lib/river/forest-river";
import { Loop } from "@/lib/river/loop";
import type { Canvas } from "@/lib/river/shapes";
import type { Gaze, HeadTurn } from "./head";
import { backUp, leap, stances, standing, stridesFor, type Move } from "./moves";
import { drawPanther } from "./panther";

/** Sharper than this costs more time than it shows. */
const MAX_PIXELS = 3_500_000;

/** What the canvas covers around the panther's shoulders, in its own units */
const AREA = { left: -560, top: -1640, width: 1120, height: 2580 };
/** The lowest and the highest that it reaches at rest */
const LOWEST = 640;
const HIGHEST = -1200;
/** The bottom of its head */
const CHIN = 330;

/** A place to rest: where its shoulders are, in units of the picture, and how far it leans. `y` counts from the middle of a row. */
type Spot = { x: number; y: number; lean: number };

type Arrangement = {
  /** Width of the picture. The panther and the branches use its units. */
  width: number;
  /** Units of the picture in one of the panther's own */
  size: number;
  /** Out from under the bank, before any row shows. This one counts from the top. */
  hideout: Spot;
  /** One for every row */
  spots: Spot[];
  /** The longest leap it takes at once, in units of the picture */
  longestLeap: number;
  /** It comes out when this much of the picture is in view. */
  entrance: number;
  /** Links to the section scroll past this line, and the first row shows then at the latest. */
  arrival: number;
  /** How far down the branches are */
  branches: number[];
};

const arrangements: Record<"wide" | "tall", Arrangement> = {
  wide: {
    width: 1920,
    size: 0.7,
    hideout: { x: 158, y: 140, lean: -0.03 },
    spots: [{ x: 228, y: -97, lean: -0.13 }, { x: 292, y: -159, lean: 0.1 }, { x: 240, y: -204, lean: -0.07 }],
    longestLeap: 950,
    entrance: 560,
    arrival: 100,
    branches: [680, 1300],
  },
  tall: {
    width: 780,
    size: 0.38,
    hideout: { x: 126, y: 190, lean: 0 },
    spots: [{ x: 112, y: 25, lean: -0.12 }, { x: 140, y: 15, lean: 0.09 }, { x: 122, y: 185, lean: -0.06 }],
    longestLeap: 500,
    entrance: 760,
    arrival: -50,
    branches: [1180, 2210],
  },
};

type Layout = {
  arrangement: Arrangement;
  /** CSS pixels in one unit of the picture */
  unit: number;
  /** Canvas pixels in one CSS pixel */
  pixels: number;
  height: number;
  /** The window's height */
  view: number;
  /** The hideout, then the spot beside each row */
  spots: Spot[];
  /** The middle of each row */
  rows: number[];
  /** The middle of each text, which is what the panther looks at */
  texts: { x: number; y: number }[];
};

/** A leap or a climb that is under way */
type Going = Move & {
  how: "leap" | "backUp";
  start: Spot;
  end: Spot;
  stance: number;
  /** The spot it rests at afterwards. Leaving it out means that it goes on. */
  spot: number | null;
  /** From 0 to 1 */
  part: number;
  seconds: number;
};

type Stillness = { held: boolean; calm: boolean };

type Options = {
  picture: HTMLElement;
  canvas: HTMLCanvasElement;
  branches: HTMLElement[];
  /** Each one shows once it has `data-in`. */
  rows: HTMLElement[];
};

/** Nowhere: far above the picture */
const AWAY: Spot = { x: 0, y: -9000, lean: 0 };

/**
 * Shows the rows of Get involved one after the other, and runs the panther. Scrolling only decides which rows
 * show. The panther rests beside the newest one, and leaps to the next in its own time.
 */
export class PantherStage {
  private readonly context: Canvas;
  private readonly loop = new Loop((ms) => this.step(ms));
  private readonly cleanup = new AbortController();
  private layout: Layout | null = null;
  private stillness: Stillness = { held: false, calm: false };
  private near = false;

  /** Seconds for its breath and tail. They stand while everything is held still. */
  private time = 0;
  /** The spot it rests at: 0 is the hideout, and null is out of sight. */
  private spot: number | null = null;
  private place = AWAY;
  private stance = 0;
  private going: Going | null = null;
  /** Seconds until it may leap again */
  private pause = 0;

  private eyes = 1;
  private gaze: Gaze = [0.8, 0.5];
  private head: HeadTurn = [0.3, 0.04];
  private watched = 0;
  private sinceBlink = 9;
  /** Seconds that it has rested at the last row */
  private rested = 0;
  /** How far each branch is pushed aside, 0 to 1 */
  private readonly pushed: number[];

  constructor(private readonly options: Options) {
    const { picture, canvas, branches } = options;
    this.context = canvas.getContext("2d")!;
    this.pushed = branches.map(() => 0);
    const { signal } = this.cleanup;

    const resizes = new ResizeObserver(() => this.layOut());
    resizes.observe(picture);
    window.addEventListener("resize", () => this.layOut(), { signal });
    const views = new IntersectionObserver(
      (entries) => {
        this.near = entries[entries.length - 1].isIntersecting;
        if (this.near) this.wake();
      },
      { rootMargin: "40% 0px 20%" },
    );
    views.observe(picture);
    window.addEventListener("scroll", () => this.near && this.wake(), { signal, passive: true });
    signal.addEventListener("abort", () => {
      resizes.disconnect();
      views.disconnect();
      this.loop.stop();
    });
  }

  destroy() {
    this.cleanup.abort();
  }

  setStill(stillness: Stillness) {
    this.stillness = stillness;
    if (this.layout && stillness.calm) this.settle();
    this.wake();
  }

  private wake() {
    if (this.layout && !this.cleanup.signal.aborted) this.loop.wake();
  }

  private layOut() {
    const { picture, canvas, rows } = this.options;
    const { clientWidth: width, clientHeight: height } = picture;
    if (!width || !height) return;
    const arrangement = arrangements[matchMedia(TALL).matches ? "tall" : "wide"];
    const unit = width / arrangement.width;
    // Rows move as they fade in, and this doesn't count that.
    const middle = (element: HTMLElement) => {
      let [x, y] = [element.offsetWidth / 2, element.offsetHeight / 2];
      for (let at: Element | null = element; at instanceof HTMLElement && at !== picture; at = at.offsetParent) {
        x += at.offsetLeft;
        y += at.offsetTop;
      }
      return { x: x / unit, y: y / unit };
    };
    const rowMiddles = rows.map((row) => middle(row.querySelector<HTMLElement>("[data-picture]")!).y);

    const size = arrangement.size * unit;
    const [areaWidth, areaHeight] = [AREA.width * size, AREA.height * size];
    const pixels = Math.min(devicePixelRatio, 2, Math.sqrt(MAX_PIXELS / (areaWidth * areaHeight)));
    canvas.width = Math.round(areaWidth * pixels);
    canvas.height = Math.round(areaHeight * pixels);
    canvas.style.width = `${areaWidth}px`;
    canvas.style.height = `${areaHeight}px`;

    const first = !this.layout;
    this.layout = {
      arrangement,
      unit,
      pixels,
      height: height / unit,
      view: innerHeight / unit,
      spots: [arrangement.hideout, ...rowMiddles.map((y, i) => ({ ...arrangement.spots[i], y: y + arrangement.spots[i].y }))],
      rows: rowMiddles,
      texts: rows.map((row) => middle(row.querySelector("p")!)),
    };
    if (first) this.showWhatIsInView();
    this.settle();
    // Resizing cleared the canvas, so draw before the browser shows it.
    this.draw();
    this.wake();
  }

  /** Rows that are already in view when the page starts stay there. */
  private showWhatIsInView() {
    const { picture, rows } = this.options;
    for (const row of rows) row.toggleAttribute("data-in", row.getBoundingClientRect().top < innerHeight);
    picture.toggleAttribute("data-ready", true);
  }

  /** Puts it at rest where it is, or where it was going. */
  private settle() {
    const { spots } = this.layout!;
    const spot = this.stillness.calm ? spots.length - 1 : (this.going?.spot ?? this.spot);
    this.going = null;
    if (spot !== null) this.restAt(spot);
  }

  private restAt(spot: number) {
    this.spot = spot;
    this.place = this.layout!.spots[spot];
    this.stance = spot % stances.length;
    this.pause = 0.35;
  }

  /** The top of the window, in units of the picture */
  private get top() {
    return -this.options.picture.getBoundingClientRect().top / this.layout!.unit;
  }

  /** How many rows the visitor has come to */
  private get reached() {
    const { rows, view, height, arrangement } = this.layout!;
    if (this.stillness.calm) return rows.length;
    const { top } = this;
    const bottom = top + view;
    const shows = (middle: number, i: number) => {
      if (i === 0 && top >= arrangement.arrival) return true;
      // The last lines are for windows so tall that the page ends before a row is far enough up.
      const line = middle + (i ? 0.3 : 0.56) * Math.min(view, height / 2);
      return bottom > Math.min(line, height - (rows.length - i) * 40);
    };
    const next = rows.findIndex((middle, i) => !shows(middle, i));
    return next < 0 ? rows.length : next;
  }

  private step(ms: number) {
    const { rows } = this.options;
    const seconds = ms / 1000;
    const reached = this.reached;
    rows.forEach((row, i) => i < reached && row.toggleAttribute("data-in", true));
    if (!this.near) return "none";

    const { held, calm } = this.stillness;
    // Rows that have shown stay, so there's no way back to the hideout.
    const goal = Math.max(reached, rows[0].hasAttribute("data-in") ? 1 : 0);
    const moving = !calm && this.move(seconds, goal);
    if (!held && !calm) this.time += seconds;
    const looking = this.look(seconds, goal);
    const pushing = this.pushBranches(seconds, moving);
    this.draw();
    if (moving || looking || pushing || this.pause > 0) return "every";
    return held || calm ? "none" : "some";
  }

  /** Returns whether it's on its way. */
  private move(seconds: number, goal: number) {
    const { arrangement, view } = this.layout!;
    const { size, entrance } = arrangement;
    if (this.going) {
      this.going.part += seconds / this.going.seconds;
      if (this.going.part < 1) return true;
      const { end, stance, spot } = this.going;
      this.going = null;
      this.place = end;
      this.stance = stance;
      this.pause = spot === null ? 0.06 : 0.35;
      this.spot = spot ?? this.spot;
    }
    this.pause = Math.max(0, this.pause - seconds);

    const { top } = this;
    if (top + view < entrance) {
      this.spot = null;
      this.place = AWAY;
      return false;
    }
    const { y } = this.place;
    const outOfSight = y + LOWEST * size < top || y + HIGHEST * size > top + view;
    if (this.spot === null || (this.spot !== goal && outOfSight)) {
      this.leapIn(goal);
      return true;
    }
    if (this.pause > 0) return false;
    if (this.spot < goal) {
      this.leapTo(this.spot + 1);
      return true;
    }
    // After scrolling back up, it follows once its head is out of the window.
    if (this.spot > goal && y + CHIN * size > top + view) {
      this.backUpTo(Math.max(1, this.spot - 1));
      return true;
    }
    return false;
  }

  /** Sets off to `end`. Halfway stops have no `spot`. */
  private go(how: Going["how"], end: Spot, stance: number, spot: number | null, seconds: (far: number) => number) {
    const far = (end.y - this.place.y) / this.layout!.arrangement.size;
    this.going = {
      how, end, stance, spot, far,
      start: this.place,
      from: stances[this.stance],
      to: stances[stance],
      part: 0,
      seconds: seconds(far),
    };
  }

  /** Long ways take a few leaps, with its weight on the other side each time. */
  private leapTo(spot: number) {
    const { arrangement, spots } = this.layout!;
    const { size, longestLeap } = arrangement;
    const [from, to] = [this.place, spots[spot]];
    const leaps = Math.max(1, Math.ceil((to.y - from.y) / longestLeap - 0.15));
    const stance = 1 - this.stance;
    const side = stance ? 1 : -1;
    const end = leaps === 1 ? to : { x: to.x + side * 26 * size, y: from.y + (to.y - from.y) / leaps, lean: side * 0.1 };
    this.go("leap", end, stance, leaps === 1 ? spot : null, (far) => 0.82 + 0.00022 * Math.min(1400, far));
  }

  /** From just above the window. That way it keeps up with fast scrolling without a rush. */
  private leapIn(spot: number) {
    const { arrangement, spots } = this.layout!;
    const { size } = arrangement;
    const to = spots[spot];
    const above = Math.max(-LOWEST * size + (spot ? 0 : 90), this.top - LOWEST * size);
    this.place = { x: to.x, y: Math.min(to.y - 300 * size, above), lean: 0 };
    this.stance = 0;
    this.go("leap", to, spot % stances.length, spot, () => 0.95);
    // It has already gathered, out of sight.
    this.going!.part = 0.3;
  }

  private backUpTo(spot: number) {
    this.go("backUp", this.layout!.spots[spot], spot % stances.length, spot, (far) => {
      const strides = stridesFor(far);
      return strides * (strides > 4 ? 0.3 : 0.42);
    });
  }

  /**
   * It watches the row that has just come in, and never the visitor. At the last one it closes its eyes and
   * smiles after a while. Returns whether its head or its eyes still move.
   */
  private look(seconds: number, goal: number) {
    const { texts, spots, arrangement } = this.layout!;
    const { calm, held } = this.stillness;
    const watched = Math.max(0, goal - 1);
    this.sinceBlink += seconds;
    if (watched !== this.watched || (this.sinceBlink > 6.5 && !held)) this.sinceBlink = 0;
    this.watched = watched;

    const last = spots.length - 1;
    this.rested = this.spot === last && goal === last && !this.going ? this.rested + seconds : 0;
    const content = calm || this.rested > 1.6;
    const [dx, dy] = [texts[watched].x - this.place.x, texts[watched].y - this.place.y - 230 * arrangement.size];
    const distance = Math.hypot(dx, dy) || 1;
    const gaze: Gaze = content ? [0, 0.5] : [dx / distance, dy / distance];
    const head: HeadTurn = content ? [0, 0.03] : [0.38 * gaze[0], (gaze[1] < 0 ? 0.2 : 0.1) * gaze[1]];

    const toward = (now: number, goal: number, speed: number) => (calm ? goal : now + (goal - now) * (1 - Math.exp(-seconds * speed)));
    this.gaze = [toward(this.gaze[0], gaze[0], 9), toward(this.gaze[1], gaze[1], 9)];
    this.head = [toward(this.head[0], head[0], 3.6), toward(this.head[1], head[1], 3.6)];
    const open = content ? 0 : 1;
    this.eyes = calm ? 0 : this.eyes + Math.max(-seconds * 2.2, Math.min(seconds * 4, open - this.eyes));
    const settled = Math.abs(this.head[0] - head[0]) < 0.004 && this.eyes === open && this.sinceBlink > 0.4;
    const waiting = this.spot === last && goal === last && !content;
    return !settled || waiting;
  }

  /** Its eyelids, with the blinks in */
  private get openness() {
    const blink = this.stillness.calm || this.sinceBlink > 0.34 ? 1 : Math.max(0.13, Math.abs(this.sinceBlink - 0.17) / 0.17);
    return Math.min(this.eyes, blink);
  }

  /** The branches shiver as it pushes past. Returns whether they're still settling. */
  private pushBranches(seconds: number, moving: boolean) {
    const { arrangement } = this.layout!;
    const { y } = this.placeNow();
    const { size } = arrangement;
    this.options.branches.forEach((branch, i) => {
      const at = arrangement.branches[i];
      const over = moving && y + 450 * size > at && y - 650 * size < at;
      this.pushed[i] += (Number(over) - this.pushed[i]) * (1 - Math.exp(-seconds * (over ? 14 : 3)));
      const shiver = this.pushed[i] * (3 + 2.4 * Math.sin(performance.now() * 0.022));
      const sway = this.stillness.calm ? 0 : 0.7 * Math.sin(this.time * 1.1 + i * 2);
      branch.style.rotate = `${(shiver + sway).toFixed(3)}deg`;
    });
    return this.pushed.some((push) => push > 0.01);
  }

  private moment() {
    const { going } = this;
    if (!going) return standing(stances[this.stance]);
    return going.how === "leap" ? leap(going.part, going) : backUp(going.part, going);
  }

  private placeNow(): Spot {
    const { going, place } = this;
    if (!going) return place;
    const { start, end } = going;
    const { across, down } = this.moment();
    return {
      x: mixed(start.x, end.x, across),
      y: start.y + down * this.layout!.arrangement.size,
      lean: mixed(start.lean, end.lean, across),
    };
  }

  private draw() {
    const { context: c, layout } = this;
    if (!layout) return;
    const { canvas } = this.options;
    const { arrangement, unit, pixels } = layout;
    canvas.hidden = this.place === AWAY && !this.going;
    if (canvas.hidden) return;
    const { x, y, lean } = this.placeNow();
    const moment = this.moment();
    const size = arrangement.size * unit;
    canvas.style.transform = `translate3d(${x * unit + AREA.left * size}px, ${y * unit + AREA.top * size}px, 0)`;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.scale(size * pixels, size * pixels);
    c.translate(-AREA.left, -AREA.top);
    c.rotate(lean);
    // In the air it's closer to the viewer.
    const closer = 1 + 0.07 * moment.air;
    c.scale(closer, closer);
    drawPanther(c, { ...moment, time: this.time, eyes: this.openness, gaze: this.gaze, head: this.head });
  }
}
