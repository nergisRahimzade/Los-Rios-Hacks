import { TALL } from "@/lib/river/forest-river";
import { Loop } from "@/lib/river/loop";
import type { Canvas, Point } from "@/lib/river/shapes";
import { riverTime } from "@/lib/river/valley-river";
import { ViewCanvas } from "@/lib/river/view-canvas";
import { MOUTH, WideningRiver, meadows, stretched, type Meadow } from "@/lib/river/widening-river";
import { Drawing } from "./beaver";
import { Leaf, spots, type Home } from "./leaves";
import { Life } from "./life";
import { drawCollar, Surroundings } from "./ripples";

/** Sharper than this costs more time than it shows. */
const MAX_PIXELS = 1_750_000;

/** What the beaver's canvas covers, in its own units. globals.css holds the same box, and so does the still picture. */
const BEAVER = { left: -700, top: -640, width: 1400, height: 850 };

/** Units that the slivers in the water drift in a second */
const FLOW = 85;
/** How much of the page's scrolling the water picks up */
const PUSH = 0.3;
/** More questions than this in a row drop no more leaves. */
const MOST_LEAVES = 3;
/** Seconds without food until a leaf comes down the river by itself */
const HUNGRY = 13;

/** Its pond's middle, below its place in the picture, and how big it's drawn there */
const POND = 170;
const SIZE = 1.08;

/** Seconds that one tap, or the last move of the mouse, goes on stroking it */
const STROKE = 2.2;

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

  constructor(
    readonly canvas: HTMLCanvasElement,
    private readonly box: typeof BEAVER,
  ) {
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
  private leaves: Leaf[] = [];
  private readonly life = new Life(() => this.leaves);
  private readonly around = new Surroundings();
  private layout: Layout | null = null;
  private onScreen = false;
  private still = false;
  private hungry = 0;
  /** Where the mouse or a finger was last, in the window */
  private pointer: Point = [0, 0];
  /** Seconds that it goes on stroking. A mouse that only rests there leaves the beaver to its own life. */
  private stroking = 0;
  private lastHeart = 0;
  /** How far the slivers in the water have come, in units */
  private run = 700;
  private scrolled = 0;
  /** What was drawn last, to tell whether a hand is on it */
  private drawn: Drawing | null = null;

  constructor(private readonly options: Options) {
    const { bank, river, beaver } = options;
    this.river = new ViewCanvas(river, bank, MOUTH);
    this.beaver = new Sheet(beaver, BEAVER);
    if (this.beaver.centerOnScreen) this.life.settle();
    this.views = new IntersectionObserver(
      (entries) => {
        this.onScreen = entries[entries.length - 1].isIntersecting;
        this.wake();
      },
      { rootMargin: "20%" },
    );
    this.resizes.observe(bank);
    this.views.observe(bank);
    // Toggle events don't bubble.
    bank.addEventListener("toggle", this.onToggle, true);
    bank.addEventListener("pointermove", this.onPointer);
    bank.addEventListener("pointerdown", this.onPointer);
    bank.addEventListener("pointerleave", this.onLeave);
    bank.addEventListener("pointercancel", this.onCancel);
    addEventListener("scroll", this.wake, { passive: true });
  }

  destroy() {
    const { bank, picture } = this.options;
    this.resizes.disconnect();
    this.views.disconnect();
    this.loop.stop();
    bank.removeEventListener("toggle", this.onToggle, true);
    bank.removeEventListener("pointermove", this.onPointer);
    bank.removeEventListener("pointerdown", this.onPointer);
    bank.removeEventListener("pointerleave", this.onLeave);
    bank.removeEventListener("pointercancel", this.onCancel);
    bank.style.cursor = "";
    removeEventListener("scroll", this.wake);
    picture.removeAttribute("data-ready");
  }

  /** Holds everything still, with the beaver munching. */
  setStill(still: boolean) {
    if (still === this.still) return;
    this.still = still;
    if (still) {
      this.leaves = [];
      this.around.clear();
      this.stroking = 0;
      this.options.bank.style.cursor = "";
      this.life.settle();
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
    this.drop((target.getBoundingClientRect().top - this.options.bank.getBoundingClientRect().top) / layout.unit);
  };

  private drop(y: number) {
    const { river, home } = this.layout!;
    const waiting = this.leaves.filter((leaf) => !leaf.taken);
    if (waiting.length >= MOST_LEAVES) return;
    const free = spots.findIndex((_, i) => !this.leaves.some(({ spot }) => spot === i));
    this.leaves = [...this.leaves, new Leaf(river, home, y, free)];
    this.wake();
  }

  private readonly onPointer = ({ clientX, clientY, target }: PointerEvent) => {
    if (!this.layout || this.still) return;
    const { bank } = this.options;
    this.pointer = [clientX, clientY];
    this.stroking = STROKE;
    bank.style.cursor = target === bank && this.drawn?.covers(this.beaver.context, this.hand) ? "grab" : "";
    this.wake();
  };

  /** A finger that lifts leaves too, but its stroke goes on for a moment. */
  private readonly onLeave = ({ pointerType }: PointerEvent) => {
    if (pointerType === "mouse") this.stroking = 0;
  };

  /** The finger turned out to scroll the page. */
  private readonly onCancel = () => {
    this.stroking = 0;
  };

  /** Where the pointer is, in the beaver's units */
  private get hand(): Point {
    const { left, top, width } = this.beaver.canvas.getBoundingClientRect();
    const scale = BEAVER.width / width;
    return [(this.pointer[0] - left) * scale + BEAVER.left, (this.pointer[1] - top) * scale + BEAVER.top];
  }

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
      meadow,
      unit,
      river: new WideningRiver(meadow, height),
      home: { x, y: stretched(meadow, height)(y) + POND * size, size: size * SIZE },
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

    const scroll = Math.max(0, scrollY - this.scrolled) / this.layout.unit;
    this.scrolled = scrollY;
    this.run += seconds * FLOW + Math.min(60, scroll * PUSH);

    const beaverShows = this.beaver.onScreen;
    this.leaves.forEach((leaf) => leaf.move(seconds));
    if (beaverShows) {
      this.liveOn(seconds);
      this.drawBeaver();
    }
    this.leaves = this.leaves.filter((leaf) => !leaf.taken);
    this.drawRiver();
    return this.life.lively || this.around.busy || this.leaves.length ? "every" : "some";
  }

  private liveOn(seconds: number) {
    const { life, around } = this;
    this.pet(seconds);
    life.move(seconds, this.beaver.centerOnScreen);
    this.hungry = life.fed || this.leaves.length ? 0 : this.hungry + seconds;
    if (this.hungry > HUNGRY) this.drop(0);
    life.splashes.splice(0).forEach(({ at, strength, wide }) => around.splash(at, strength, wide));
    life.ripples.splice(0).forEach(({ at, from, to }) => around.ripple(at, from, to));
    const { drawn } = this;
    if (drawn && life.wetShake > 0.3 && Math.random() < seconds * 34)
      around.spray(drawn.headFrame.at, Math.random() < 0.5 ? -1 : 1);
    if (drawn && life.crumbs && Math.random() < seconds * 6) around.crumb(drawn.mouth);
    around.move(seconds);
  }

  /** The mouse over it, or a finger on it, strokes it. */
  private pet(seconds: number) {
    const { life, drawn } = this;
    this.stroking = Math.max(0, this.stroking - seconds);
    const hand = this.stroking > 0 && drawn ? this.hand : null;
    const there =
      hand !== null &&
      // Once it's on its back, it has moved away under the hand.
      (life.petting ? Math.abs(hand[0]) < 480 && hand[1] > -480 && hand[1] < 130 : drawn!.covers(this.beaver.context, hand));
    life.stroke(there ? hand : null);
    this.lastHeart += seconds;
    if (!there || !life.petting || this.lastHeart < 0.42) return;
    this.lastHeart = 0;
    this.around.heart(drawn!.overHead(Math.random() * 2 - 1));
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
    this.leaves.filter((leaf) => !leaf.close).forEach((leaf) => leaf.draw(c));
  }

  private drawBeaver() {
    const { x, y, size } = this.layout!.home;
    this.beaver.draw((c) => {
      const drawing = (this.drawn = new Drawing(c, this.life.pose));
      this.around.drawBehind(c);
      drawCollar(c, drawing.waterline);
      drawing.draw();
      // Leaves that wait for it lie in front of it.
      c.save();
      c.scale(1 / size, 1 / size);
      c.translate(-x, -y);
      this.leaves.filter((leaf) => leaf.close).forEach((leaf) => leaf.draw(c));
      c.restore();
      this.around.drawInFront(c);
    });
  }
}
