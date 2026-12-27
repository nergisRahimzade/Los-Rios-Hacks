import { Loop } from "./loop";
import { River } from "./river";
import type { Canvas } from "./shapes";
import { riverTime } from "./valley-river";

type Draw = (c: Canvas, time: number) => void;

/** Water that spans the window. */
export type StripLayout = {
  /** Size of the strip, in the units of the picture */
  width: number;
  height: number;
  /** Prepares the drawing for a strip that is `stretch` times as wide as the picture. */
  layOut: (stretch: number) => Draw;
};

/** One river that stretches to the window's width */
export const singleRiver =
  (banks: number[][], draw: (c: Canvas, river: River, time: number) => void): StripLayout["layOut"] =>
  (stretch) => {
    const river = new River(banks.map(([ax, ay, bx, by]) => [ax * stretch, ay, bx * stretch, by]));
    return (c, time) => draw(c, river, time);
  };

export type StripLayouts = {
  wide: StripLayout;
  narrow: StripLayout;
  /** The windows that get the narrow one, as a media query */
  narrowWindows: string;
};

/** Sharper than this costs more time than it shows. */
const MAX_PIXELS = 2_500_000;

/** A river that crosses the page, on a canvas of its own. It rests while it's off screen. */
export class RiverStrip {
  private readonly context: CanvasRenderingContext2D;
  private readonly loop = new Loop(() => this.step());
  private readonly resizes = new ResizeObserver(() => this.layOut());
  private readonly views: IntersectionObserver;
  private drawing: Draw | null = null;
  /** Canvas pixels in one unit of the layout */
  private scale = 1;
  private still = false;
  private onScreen = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly layouts: StripLayouts,
    private readonly onDrawn: () => void,
  ) {
    this.context = canvas.getContext("2d")!;
    this.views = new IntersectionObserver((entries) => {
      this.onScreen = entries[entries.length - 1].isIntersecting;
      this.wake();
    });
    this.resizes.observe(canvas);
    this.views.observe(canvas);
  }

  destroy() {
    this.resizes.disconnect();
    this.views.disconnect();
    this.loop.stop();
  }

  setStill(still: boolean) {
    this.still = still;
    this.wake();
  }

  private wake() {
    if (this.drawing && this.onScreen && !this.still) this.loop.wake();
  }

  private layOut() {
    const { canvas, layouts } = this;
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    const layout = matchMedia(layouts.narrowWindows).matches ? layouts.narrow : layouts.wide;
    const pixels = Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (clientWidth * clientHeight)));
    canvas.width = Math.round(clientWidth * pixels);
    canvas.height = Math.round(clientHeight * pixels);
    this.scale = canvas.height / layout.height;
    // The river stretches to the window's width, like the ledge above the clearing.
    this.drawing = layout.layOut(canvas.width / this.scale / layout.width);
    // Resizing cleared the canvas, so draw before the browser shows it.
    this.draw();
    this.onDrawn();
    this.wake();
  }

  private step() {
    if (!this.onScreen || this.still) return "none";
    this.draw();
    return "some";
  }

  private draw() {
    const { canvas, context, drawing, scale } = this;
    if (!drawing) return;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    drawing(context, riverTime(this.still || !this.onScreen));
  }
}
