import { DeepRiver, depths } from "./deep-river";
import { TALL } from "./forest-river";
import { Loop } from "./loop";
import { riverTime } from "./valley-river";
import { ViewCanvas } from "./view-canvas";

/** Units that the slivers drift in a second */
const FLOW = 70;

/** Runs the river under the beaver. It rests while it's off screen. */
export class DeepStage {
  private readonly view: ViewCanvas;
  private readonly loop = new Loop((ms) => this.step(ms / 1000));
  private readonly resizes = new ResizeObserver(() => this.layOut());
  private readonly views: IntersectionObserver;
  private river: DeepRiver | null = null;
  private run = 0;
  private still = false;
  private onScreen = false;

  /** The river fills `box`, and `onDrawn` is called once it shows. */
  constructor(canvas: HTMLCanvasElement, private readonly box: HTMLElement, private readonly onDrawn: () => void) {
    this.view = new ViewCanvas(canvas, box);
    this.views = new IntersectionObserver((entries) => {
      this.onScreen = entries[entries.length - 1].isIntersecting;
      this.wake();
    }, { rootMargin: "20%" });
    this.resizes.observe(box);
    this.views.observe(box);
    addEventListener("scroll", this.wake, { passive: true });
  }

  destroy() {
    this.resizes.disconnect();
    this.views.disconnect();
    this.loop.stop();
    removeEventListener("scroll", this.wake);
  }

  setStill(still: boolean) {
    if (still === this.still) return;
    this.still = still;
    this.draw();
    this.wake();
  }

  private readonly wake = () => {
    if (this.river && this.onScreen) this.loop.wake();
  };

  private layOut() {
    const { clientWidth, clientHeight } = this.box;
    if (!clientWidth || !clientHeight) return;
    const layout = matchMedia(TALL).matches ? depths.tall : depths.wide;
    this.river = new DeepRiver(layout, (clientHeight / clientWidth) * layout.width);
    this.view.layOut(layout.width);
    // Resizing cleared the canvas, so draw before the browser shows it.
    this.draw();
    this.onDrawn();
    this.wake();
  }

  private step(seconds: number) {
    if (!this.onScreen) return "none";
    const moved = this.view.place();
    if (this.still) {
      if (moved) this.draw();
      return "none";
    }
    this.run += seconds * FLOW;
    this.draw();
    return "some";
  }

  private draw() {
    if (!this.river) return;
    const { from, span } = this.view;
    this.river.draw(this.view.clear(), riverTime(this.still || !this.onScreen), this.run, from, from + span);
  }
}
