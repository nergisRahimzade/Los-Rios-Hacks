import type { Canvas } from "./shapes";

/** Sharper than this costs more time than it shows. */
const MAX_PIXELS = 3_500_000;

/**
 * A canvas for a picture that is much higher than the window. It only covers the part in view, and moves along
 * when that part changes. Heights are in units of the picture, and 0 is the top of `box`.
 */
export class ViewCanvas {
  readonly context: Canvas;
  /** The part of the picture that it covers now */
  from = 0;
  span = 0;
  /** CSS pixels in one unit of the picture */
  private unit = 1;
  private height = 0;
  /** Canvas pixels in one unit */
  private sharpness = 1;

  /** `reach` is how far the picture goes on above the box. */
  constructor(private readonly canvas: HTMLCanvasElement, private readonly box: HTMLElement, private readonly reach = 0) {
    this.context = canvas.getContext("2d")!;
  }

  /** `width` is the picture's width in units. Draw right after this, because it clears the canvas. */
  layOut(width: number) {
    const { canvas, box, reach } = this;
    this.unit = box.clientWidth / width;
    this.height = box.clientHeight / this.unit;
    // Higher than the window, so that it isn't moved on every bit of scrolling
    this.span = Math.min(this.height + reach, (innerHeight * 1.5) / this.unit);
    const pixels = Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (box.clientWidth * this.span * this.unit)));
    canvas.style.height = `${this.span * this.unit}px`;
    canvas.width = Math.round(box.clientWidth * pixels);
    canvas.height = Math.round(this.span * this.unit * pixels);
    this.sharpness = canvas.width / width;
    this.place(true);
  }

  /** Moves to the part in view. Returns whether it had to move. */
  place(always = false) {
    const { unit, span, height, reach } = this;
    const top = -this.box.getBoundingClientRect().top / unit;
    const view = innerHeight / unit;
    const covered = this.from <= Math.max(-reach, top) && this.from + span >= Math.min(height, top + view);
    if (covered && !always) return false;
    const from = Math.max(-reach, Math.min(height - span, top - (span - view) / 2));
    if (from === this.from && !always) return false;
    this.from = from;
    this.canvas.style.transform = `translate3d(0, ${from * unit}px, 0)`;
    return true;
  }

  /** Clears it, and gets it ready for drawing in units of the picture. */
  clear() {
    const { context: c, canvas, sharpness, from } = this;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.setTransform(sharpness, 0, 0, sharpness, 0, -from * sharpness);
    return c;
  }
}
