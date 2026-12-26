import { TALL } from "@/lib/river/forest-river";
import { Loop } from "@/lib/river/loop";
import type { Canvas } from "@/lib/river/shapes";
import { riverTime } from "@/lib/river/valley-river";
import { MOUTH, WideningRiver, meadows, stretched, type Meadow } from "@/lib/river/widening-river";
import { drawBeaver } from "./beaver";
import { Leaf, type Home } from "./leaves";
import { Mood, munching, type Lure } from "./mood";
import { leafy } from "./pen";
import { drawCrumbs, drawFoam, drawRipples, drawSplash } from "./ripples";
import { drawUnderside } from "./underside";

/** Sharper than this costs more time than it shows. */
const MAX_PIXELS = 3_500_000;

/** What each canvas covers, in the beaver's own units. globals.css holds the same boxes, and so do the still pictures. */
const BEAVER = { left: -560, top: -420, width: 1120, height: 800 };
const UNDERSIDE = { left: -420, top: -20, width: 860, height: 450 };

/** Units that the slivers in the water drift in a second */
const FLOW = 85;
/** How much of the page's scrolling the water picks up */
const PUSH = 0.3;
const MOST_LEAVES = 4;

type Options = {
  /** The whole picture, above and below the surface. It gets `data-ready` once the canvases have drawn. */
  picture: HTMLElement;
  /** The part above the surface */
  bank: HTMLElement;
  river: HTMLCanvasElement;
  beaver: HTMLCanvasElement;
  underside: HTMLCanvasElement;
};

type Layout = {
  meadow: Meadow;
  river: WideningRiver;
  /** CSS pixels in one unit of the picture */
  unit: number;
  /** Height of the bank in units */
  height: number;
  /** The beaver's place on the stretched picture */
  home: Home;
  /** The river's canvas: canvas pixels in one unit, and its height in units */
  sharpness: number;
  span: number;
};

/** A canvas with its drawing context */
class Sheet {
  readonly context: Canvas;

  constructor(readonly canvas: HTMLCanvasElement, private readonly box: typeof BEAVER) {
    this.context = canvas.getContext("2d")!;
  }

  layOut() {
    const { clientWidth, clientHeight } = this.canvas;
    const pixels = Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / 2 / (clientWidth * clientHeight || 1)));
    this.canvas.width = Math.round(clientWidth * pixels);
    this.canvas.height = Math.round(clientHeight * pixels);
  }

  /** Clears it, and calls `draw` with the beaver's middle at 0, 0. */
  draw(draw: (c: Canvas) => void) {
    const { canvas, context: c, box } = this;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    const scale = canvas.width / box.width;
    c.setTransform(scale, 0, 0, scale, -box.left * scale, -box.top * scale);
    draw(c);
  }

  get onScreen() {
    const { top, bottom } = this.canvas.getBoundingClientRect();
    return bottom > 0 && top < innerHeight;
  }

  get centerOnScreen() {
    const { top, bottom } = this.canvas.getBoundingClientRect();
    const center = (top + bottom) / 2;
    return center > 0 && center < innerHeight;
  }
}

/** Runs the river between FAQ and Schedule, and the beaver in it. It rests while they're off screen. */
export class BeaverStage {
  private readonly loop = new Loop((ms) => this.step(ms / 1000));
  private readonly resizes = new ResizeObserver(() => this.layOut());
  private readonly views: IntersectionObserver;
  private readonly riverContext: Canvas;
  private readonly beaver: Sheet;
  private readonly underside: Sheet;
  private readonly mood = new Mood();
  private layout: Layout | null = null;
  private leaves: Leaf[] = [];
  private onScreen = false;
  private still = false;
  /** Seconds that the beaver has moved */
  private time = 0;
  private stroke = 0;
  /** How far the slivers in the water have come, in units */
  private run = 700;
  private scrolled = 0;
  /** Where the river's canvas starts, in units */
  private from = 0;
  private passed = 0;

  constructor(private readonly options: Options) {
    const { picture, bank, river, beaver, underside } = options;
    this.riverContext = river.getContext("2d")!;
    this.beaver = new Sheet(beaver, BEAVER);
    this.underside = new Sheet(underside, UNDERSIDE);
    if (this.beaver.centerOnScreen) this.mood.settle();
    this.views = new IntersectionObserver(([entry]) => {
      this.onScreen = entry.isIntersecting;
      this.wake();
    }, { rootMargin: "20%" });
    this.resizes.observe(bank);
    this.views.observe(picture);
    // Toggle events don't bubble.
    bank.addEventListener("toggle", this.onToggle, true);
    addEventListener("scroll", this.wake, { passive: true });
  }

  destroy() {
    const { bank, picture } = this.options;
    this.resizes.disconnect();
    this.views.disconnect();
    this.loop.stop();
    bank.removeEventListener("toggle", this.onToggle, true);
    removeEventListener("scroll", this.wake);
    picture.removeAttribute("data-ready");
  }

  /** Holds everything still, with the beaver munching. */
  setStill(still: boolean) {
    if (still === this.still) return;
    this.still = still;
    if (still) {
      this.leaves = [];
      this.mood.settle();
    }
    this.drawAll();
    this.wake();
  }

  private readonly wake = () => {
    if (this.layout && this.onScreen) this.loop.wake();
  };

  /** Opening a question drops a leaf into the river beside it. */
  private readonly onToggle = ({ target }: Event) => {
    const { layout, still } = this;
    if (!layout || still || !(target instanceof HTMLDetailsElement) || !target.open) return;
    const { unit, home, river, meadow } = layout;
    const y = (target.getBoundingClientRect().top - this.options.bank.getBoundingClientRect().top) / unit;
    // Tall windows only have room on the right of the beaver.
    const side = meadow === meadows.tall || this.passed++ % 2 ? 1 : -1;
    this.leaves = [...this.leaves.slice(1 - MOST_LEAVES), new Leaf(river, home, y, side)];
    this.wake();
  };

  private layOut() {
    const { bank, river: canvas, picture } = this.options;
    const { clientWidth, clientHeight } = bank;
    if (!clientWidth || !clientHeight) return;
    const meadow = matchMedia(TALL).matches ? meadows.tall : meadows.wide;
    const unit = clientWidth / meadow.width;
    const height = clientHeight / unit;
    const { x, y, size } = meadow.beaver;
    // Higher than the window, so that it isn't moved on every bit of scrolling
    const span = Math.min(height + MOUTH, (innerHeight * 1.5) / unit);
    const pixels = Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (clientWidth * span * unit)));
    canvas.style.height = `${span * unit}px`;
    canvas.width = Math.round(clientWidth * pixels);
    canvas.height = Math.round(span * unit * pixels);
    const before = this.layout;
    this.layout = {
      meadow, unit, height, span,
      river: new WideningRiver(meadow, height),
      home: { x, y: stretched(meadow, height)(y), size },
      sharpness: canvas.width / meadow.width,
    };
    if (meadow === before?.meadow) this.leaves.forEach((leaf) => leaf.follow(this.layout!.river, this.layout!.home));
    else this.leaves = [];
    this.beaver.layOut();
    this.underside.layOut();
    this.scrolled = scrollY;
    // Resizing cleared the canvases, so draw before the browser shows them.
    this.place(true);
    this.drawAll();
    picture.setAttribute("data-ready", "");
    this.wake();
  }

  /** Moves the river's canvas to the part in view. Returns whether it had to move. */
  private place(always = false) {
    const { unit, span, height } = this.layout!;
    const top = -this.options.bank.getBoundingClientRect().top / unit;
    const view = innerHeight / unit;
    const covered = this.from <= Math.max(-MOUTH, top) && this.from + span >= Math.min(height, top + view);
    if (covered && !always) return false;
    const from = Math.max(-MOUTH, Math.min(height - span, top - (span - view) / 2));
    if (from === this.from && !always) return false;
    this.from = from;
    this.options.river.style.transform = `translate3d(0, ${from * unit}px, 0)`;
    return true;
  }

  private step(seconds: number) {
    if (!this.layout || !this.onScreen) return "none";
    const moved = this.place();
    if (this.still) {
      if (moved) this.drawRiver();
      return "none";
    }

    this.time += seconds;
    const scroll = Math.max(0, scrollY - this.scrolled) / this.layout.unit;
    this.scrolled = scrollY;
    this.run += seconds * FLOW + Math.min(60, scroll * PUSH);

    const beaverShows = this.beaver.onScreen;
    this.leaves.forEach((leaf) => leaf.move(seconds));
    if (beaverShows) {
      this.mood.move(seconds, this.lure(), this.beaver.centerOnScreen);
      if (this.mood.diving) this.leaves.filter((leaf) => leaf.arrived).forEach((leaf) => leaf.pull());
      this.drawAbove();
    }
    this.leaves = this.leaves.filter((leaf) => !leaf.gone);
    this.drawRiver();
    if (this.underside.onScreen) {
      this.stroke += seconds * (this.mood.lively ? 11 : 3.4);
      this.drawBelow();
    }
    return this.mood.lively || this.leaves.some((leaf) => !leaf.arrived) ? "every" : "some";
  }

  /** The leaf that is closest to the beaver */
  private lure(): Lure | null {
    const leaf = this.leaves[0];
    if (!leaf) return null;
    const { x, y } = this.layout!.home;
    const [dx, dy] = [leaf.place[0] - x, leaf.place[1] - y];
    const distance = Math.hypot(dx, dy) || 1;
    return { gaze: [dx / distance, dy / distance], near: leaf.arrived };
  }

  private drawAll() {
    if (!this.layout) return;
    this.drawRiver();
    this.drawAbove();
    this.drawBelow();
  }

  private drawRiver() {
    const { riverContext: c, from } = this;
    const { river, sharpness, span } = this.layout!;
    const { canvas } = c;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.setTransform(sharpness, 0, 0, sharpness, 0, -from * sharpness);
    river.draw(c, riverTime(this.still || !this.onScreen), this.run, from, from + span);
    this.leaves.forEach((leaf) => leaf.draw(c));
  }

  private drawAbove() {
    const pose = this.still ? munching : this.mood.pose;
    this.beaver.draw((c) => {
      drawRipples(c, this.time);
      drawBeaver(c, pose);
      drawFoam(c, pose.sink);
      if (this.still) return;
      drawSplash(c, this.mood.splash);
      if (this.mood.crumbs !== null) drawCrumbs(c, this.mood.crumbs, leafy.light);
    });
  }

  private drawBelow() {
    const { sink } = this.still ? munching : this.mood.pose;
    this.underside.draw((c) => drawUnderside(c, { stroke: this.stroke, wag: 0.1 * Math.sin(this.time * 1.6), sink: sink * 0.22 }));
  }
}
