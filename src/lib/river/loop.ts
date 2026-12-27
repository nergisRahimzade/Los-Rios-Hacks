/** The slow flow looks the same at 30 frames a second, and takes half the work. */
const SLOW_FRAME = 30;

/**
 * Milliseconds between frames that look jerky. Browsers that save power give every page only 30 frames a second,
 * which is 33 of these, and a softer picture would not change that.
 */
export const JERKY_FRAME = 40;

/**
 * Calls `draw` with the milliseconds since the last frame, for as long as it asks for more. It asks
 * for "every" frame, only "some" of them, or "none" until `wake` is called.
 */
export class Loop {
  private frame = 0;
  private last = 0;
  private pace: "every" | "some" | "none" = "every";

  constructor(private readonly draw: (ms: number) => "every" | "some" | "none") {}

  wake = () => {
    this.pace = "every";
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  };

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    const passed = now - this.last;
    if (this.pace === "some" && passed < SLOW_FRAME) return;
    this.last = now;
    // After a pause, such as another tab, the river goes on from where it was.
    this.pace = this.draw(Math.max(0, Math.min(60, passed)));
    if (this.pace === "none") this.stop();
  };
}
