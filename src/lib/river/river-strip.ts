import { clearingRivers, UPRIGHT, type StripLayout, type StripName } from "./clearing-rivers";
import { Loop } from "./loop";
import { drawRiver, River } from "./river";

/** Sharper than this costs more time than it shows. */
const MAX_PIXELS = 2_500_000;

/** A river that crosses the page, on a canvas of its own. It rests while it's off screen. */
export class RiverStrip {
  private readonly context: CanvasRenderingContext2D;
  private readonly loop = new Loop((ms) => this.step(ms));
  private readonly resizes = new ResizeObserver(() => this.layOut());
  private readonly views: IntersectionObserver;
  private river: River | null = null;
  private layout: StripLayout | null = null;
  /** Canvas pixels in one unit of the layout */
  private scale = 1;
  private time = 0;
  private still = false;
  private onScreen = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly name: StripName,
    private readonly onDrawn: () => void,
  ) {
    this.context = canvas.getContext("2d")!;
    this.views = new IntersectionObserver(([entry]) => {
      this.onScreen = entry.isIntersecting;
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
    if (this.river && this.onScreen && !this.still) this.loop.wake();
  }

  private layOut() {
    const { canvas, name } = this;
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    const layout = clearingRivers[matchMedia(UPRIGHT).matches ? "upright" : "wide"][name];
    const pixels = Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (clientWidth * clientHeight)));
    canvas.width = Math.round(clientWidth * pixels);
    canvas.height = Math.round(clientHeight * pixels);
    this.layout = layout;
    this.scale = canvas.height / layout.height;
    // The river stretches to the window's width, like the ledge above the clearing.
    const stretch = canvas.width / this.scale / layout.width;
    this.river = new River(layout.banks.map(([ax, ay, bx, by]) => [ax * stretch, ay, bx * stretch, by]));
    // Resizing cleared the canvas, so draw before the browser shows it.
    this.draw();
    this.onDrawn();
    this.wake();
  }

  private step(ms: number) {
    if (!this.onScreen || this.still) return "none";
    this.time += ms / 1000;
    this.draw();
    return "some";
  }

  private draw() {
    const { canvas, context, river, layout, scale, time } = this;
    if (!river || !layout) return;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    drawRiver(context, river, layout.look, time);
  }
}
