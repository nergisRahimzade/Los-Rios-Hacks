import { TALL } from "@/lib/river/forest-river";
import { Loop } from "@/lib/river/loop";
import type { Point } from "@/lib/river/shapes";
import { riverTime } from "@/lib/river/valley-river";
import { ViewCanvas } from "@/lib/river/view-canvas";
import { Beaver } from "./beaver";
import { Bird } from "./bird";
import { Cougar } from "./cougar";
import { fields, type Field } from "./layout";
import { Trifles } from "./mascot";
import { loadMascots, type DrawFrame } from "./sprites";
import { MeadowWater } from "./water";

/** The water looks the same at 30 frames a second, and takes half the work. */
const WATER_FRAME = 0.03;
/** Units between the rings that a mouse leaves */
const RING_SPACING = 46;
/** A mascot answers once in this many seconds. */
const PATIENCE = 1.5;

type Options = {
  /** The whole picture */
  picture: HTMLElement;
  water: HTMLCanvasElement;
  mascots: HTMLCanvasElement;
  /** Called once the canvases show */
  onDrawn: () => void;
};

/** Everything that lives in the picture. A new arrangement gets a new one. */
class Life {
  readonly water: MeadowWater;
  readonly trifles: Trifles;
  readonly hawk: Bird;
  readonly falcon: Bird;
  /** From back to front */
  readonly mascots;

  constructor(readonly field: Field) {
    this.water = new MeadowWater(field);
    this.trifles = new Trifles((x, y, size) => this.water.addRing(x, y, size));
    this.hawk = new Bird("hawk", field, this.trifles);
    this.falcon = new Bird("falcon", field, this.trifles);
    this.mascots = [new Beaver(field, this.trifles), new Cougar(field, this.trifles), this.hawk, this.falcon];
  }

  live(seconds: number) {
    this.hawk.avoid(this.falcon, seconds);
    this.falcon.avoid(this.hawk, seconds);
    for (const mascot of this.mascots) mascot.live(seconds);
    this.trifles.live(seconds);
    this.water.live(seconds);
  }
}

/** Runs the river's end and the four mascots around it. It rests while it's off screen. */
export class MeadowStage {
  private readonly loop = new Loop((ms) => this.step(ms / 1000));
  private readonly resizes = new ResizeObserver(() => this.layOut());
  private readonly views: IntersectionObserver;
  private readonly water: ViewCanvas;
  private readonly mascots: ViewCanvas;
  private life: Life | null = null;
  private drawFrame: DrawFrame | null = null;
  private left = false;
  private onScreen = false;
  private still = false;
  private sinceWater = 0;
  private lastRing: Point = [0, 0];
  /** When each mascot last answered */
  private readonly answered = new WeakMap<object, number>();

  constructor(private readonly options: Options) {
    this.water = new ViewCanvas(options.water, options.picture);
    this.mascots = new ViewCanvas(options.mascots, options.picture);
    this.views = new IntersectionObserver((entries) => {
      this.onScreen = entries[entries.length - 1].isIntersecting;
      this.wake();
    }, { rootMargin: "20%" });
    void this.begin();
  }

  destroy() {
    this.left = true;
    this.resizes.disconnect();
    this.views.disconnect();
    this.loop.stop();
    removeEventListener("scroll", this.wake);
    removeEventListener("pointermove", this.onMove);
    removeEventListener("click", this.onClick);
    this.options.picture.style.cursor = "";
  }

  setStill(still: boolean) {
    if (still === this.still) return;
    this.still = still;
    if (still) this.life?.trifles.clear();
    this.draw();
    this.wake();
  }

  private async begin() {
    try {
      this.drawFrame = await loadMascots();
    } catch {
      // The still picture stays.
      return;
    }
    if (this.left) return;
    this.resizes.observe(this.options.picture);
    this.views.observe(this.options.picture);
    addEventListener("scroll", this.wake, { passive: true });
    addEventListener("pointermove", this.onMove, { passive: true });
    addEventListener("click", this.onClick);
  }

  private readonly wake = () => {
    if (this.life && this.onScreen) this.loop.wake();
  };

  private layOut() {
    const { picture, onDrawn } = this.options;
    if (!picture.clientWidth || !picture.clientHeight) return;
    const field = matchMedia(TALL).matches ? fields.tall : fields.wide;
    if (this.life?.field !== field) this.life = new Life(field);
    this.water.layOut(field.width);
    this.mascots.layOut(field.width);
    // Resizing cleared the canvases, so draw before the browser shows them.
    this.draw();
    onDrawn();
    this.wake();
  }

  private step(seconds: number) {
    if (!this.life || !this.onScreen) return "none";
    const waterMoved = this.water.place();
    const mascotsMoved = this.mascots.place();
    if (this.still) {
      if (waterMoved || mascotsMoved) this.draw();
      return "none";
    }
    this.life.live(seconds);
    this.sinceWater += seconds;
    if (waterMoved || this.sinceWater > WATER_FRAME) this.drawWater();
    this.drawMascots();
    return "every";
  }

  private draw() {
    this.drawWater();
    this.drawMascots();
  }

  private drawWater() {
    this.sinceWater = 0;
    const { from, span } = this.water;
    this.life?.water.draw(this.water.clear(), riverTime(this.still || !this.onScreen), from, from + span);
  }

  private drawMascots() {
    const { life, drawFrame } = this;
    if (!life || !drawFrame) return;
    const c = this.mascots.clear();
    for (const mascot of life.mascots) mascot.draw(c, drawFrame);
    life.trifles.draw(c);
  }

  /** Where the mouse or a finger is, in units of the picture */
  private spotOf({ clientX, clientY }: MouseEvent): Point {
    const { left, top, width } = this.options.picture.getBoundingClientRect();
    const unit = width / this.life!.field.width;
    return [(clientX - left) / unit, (clientY - top) / unit];
  }

  /** The mascot at a spot, unless something else lies on top of it there */
  private mascotAt(event: MouseEvent, [x, y]: Point) {
    if (event.target instanceof Element && event.target.closest("a, button, [role]")) return undefined;
    return this.life!.mascots.findLast((mascot) => mascot.covers(x, y));
  }

  private greet(mascot: ReturnType<MeadowStage["mascotAt"]>) {
    if (!mascot || this.still) return;
    const now = performance.now() / 1000;
    if (now - (this.answered.get(mascot) ?? -PATIENCE) < PATIENCE) return;
    this.answered.set(mascot, now);
    mascot.greet();
  }

  private readonly onMove = (event: PointerEvent) => {
    if (!this.life || !this.onScreen) return;
    const spot = this.spotOf(event);
    const mascot = event.pointerType === "mouse" ? this.mascotAt(event, spot) : undefined;
    this.options.picture.style.cursor = mascot && !this.still ? "pointer" : "";
    this.greet(mascot);
    // The land covers the rings that fall beside the water.
    if (this.still || Math.hypot(spot[0] - this.lastRing[0], spot[1] - this.lastRing[1]) < RING_SPACING) return;
    this.lastRing = spot;
    this.life.water.addRing(...spot);
  };

  private readonly onClick = (event: MouseEvent) => {
    if (!this.life || !this.onScreen) return;
    const spot = this.spotOf(event);
    const mascot = this.mascotAt(event, spot);
    if (mascot) this.greet(mascot);
    else if (!this.still) this.life.water.addRing(...spot);
  };
}
