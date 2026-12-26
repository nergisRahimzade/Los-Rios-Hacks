import { TALL } from "@/lib/river/forest-river";
import { Loop } from "@/lib/river/loop";
import type { Canvas } from "@/lib/river/shapes";
import { riverTime } from "@/lib/river/valley-river";
import { ViewCanvas } from "@/lib/river/view-canvas";
import { MOUTH, WideningRiver, meadows, stretched, type Meadow } from "@/lib/river/widening-river";
import { drawBeaver } from "./beaver";
import { Leaf, type Home } from "./leaves";
import { Mood, munching, type Lure } from "./mood";
import { leafy } from "./pen";
import { drawCrumbs, drawFoam, drawRipples, drawSplash } from "./ripples";

/** Sharper than this costs more time than it shows. */
const MAX_PIXELS = 1_750_000;

/** What the beaver's canvas covers, in its own units. globals.css holds the same box, and so does the still picture. */
const BEAVER = { left: -560, top: -420, width: 1120, height: 800 };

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
};

type Layout = {
  meadow: Meadow;
  river: WideningRiver;
  /** CSS pixels in one unit of the picture */
  unit: number;
  /** The beaver's place on the stretched picture */
  home: Home;
};

/** A canvas with its drawing context */
class Sheet {
  readonly context: Canvas;

  constructor(readonly canvas: HTMLCanvasElement, private readonly box: typeof BEAVER) {
    this.context = canvas.getContext("2d")!;
  }

  layOut() {
    const { clientWidth, clientHeight } = this.canvas;
    const pixels = Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (clientWidth * clientHeight || 1)));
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
  private readonly river: ViewCanvas;
  private readonly beaver: Sheet;
  private readonly mood = new Mood();
  private layout: Layout | null = null;
  private leaves: Leaf[] = [];
  private onScreen = false;
  private still = false;
  /** Seconds that the beaver has moved */
  private time = 0;
  /** How far the slivers in the water have come, in units */
  private run = 700;
  private scrolled = 0;
  private passed = 0;

  constructor(private readonly options: Options) {
    const { bank, river, beaver } = options;
    this.river = new ViewCanvas(river, bank, MOUTH);
    this.beaver = new Sheet(beaver, BEAVER);
    if (this.beaver.centerOnScreen) this.mood.settle();
    this.views = new IntersectionObserver((entries) => {
      this.onScreen = entries[entries.length - 1].isIntersecting;
      this.wake();
    }, { rootMargin: "20%" });
    this.resizes.observe(bank);
    this.views.observe(bank);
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
    const { bank, picture } = this.options;
    const { clientWidth, clientHeight } = bank;
    if (!clientWidth || !clientHeight) return;
    const meadow = matchMedia(TALL).matches ? meadows.tall : meadows.wide;
    const unit = clientWidth / meadow.width;
    const height = clientHeight / unit;
    const { x, y, size } = meadow.beaver;
    const before = this.layout;
    this.layout = {
      meadow, unit,
      river: new WideningRiver(meadow, height),
      home: { x, y: stretched(meadow, height)(y), size },
    };
    if (meadow === before?.meadow) this.leaves.forEach((leaf) => leaf.follow(this.layout!.river, this.layout!.home));
    else this.leaves = [];
    this.river.layOut(meadow.width);
    this.beaver.layOut();
    this.scrolled = scrollY;
    // Resizing cleared the canvases, so draw before the browser shows them.
    this.drawAll();
    picture.setAttribute("data-ready", "");
    this.wake();
  }

  private step(seconds: number) {
    if (!this.layout || !this.onScreen) return "none";
    const moved = this.river.place();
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
      this.drawBeaver();
    }
    this.leaves = this.leaves.filter((leaf) => !leaf.gone);
    this.drawRiver();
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
    this.drawBeaver();
  }

  private drawRiver() {
    const { from, span } = this.river;
    const c = this.river.clear();
    this.layout!.river.draw(c, riverTime(this.still || !this.onScreen), this.run, from, from + span);
    this.leaves.forEach((leaf) => leaf.draw(c));
  }

  private drawBeaver() {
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
}
