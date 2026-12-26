import { Loop } from "@/lib/river/loop";

/** Names above and below the middle one that are ready to come in */
export const REACH = 3;
/** Milliseconds that a name rests before the next one comes by itself */
const REST = 2600;
/** Pixels of wheel movement for one name */
const WHEEL_STEP = 60;
/** How far, in milliseconds of its last speed, a name goes on after a drag */
const GLIDE = 90;

export const wrap = (n: number, count: number) => ((n % count) + count) % count;

/** Where a name stands that is `away` names from the middle. The ones farther out are smaller, and at the ends they fade. */
export function placeName(away: number, shown: number) {
  const distance = Math.abs(away);
  const opacity = Math.max(0, Math.min(1, (shown - distance) * 1.25)) * (1 - Math.min(distance, 2) * 0.12);
  const spread = Math.sign(away) * (Math.min(1, distance) * 10 - Math.max(0, distance - 1) * distance * 3);
  return {
    transform: `translate(calc(${(distance ** 2 * 13).toFixed(2)} * var(--unit)), calc(${away.toFixed(4)} * var(--gap) + ${spread.toFixed(2)} * var(--unit))) scale(${(1 - Math.min(REACH, distance) * 0.085).toFixed(4)})`,
    opacity: opacity.toFixed(3),
    visibility: opacity < 0.01 ? ("hidden" as const) : ("visible" as const),
  };
}

/** The same name on the board, which only shows what is in front of it */
export const placeOnBoard = (away: number) => ({
  transform: `translateY(${(away * 100).toFixed(2)}%)`,
  visibility: Math.abs(away) > 1.1 ? ("hidden" as const) : ("visible" as const),
});

/** The names that a list of this length shows at once, counted from the middle. A short one shows nobody twice. */
export const namesShown = (count: number) => Math.min(2, Math.floor((count - 1) / 2) || Number(count > 1)) + 0.95;

type Options = {
  /** The box with the names. Dragging, the wheel, and the arrow keys work on it. */
  box: HTMLElement;
  /** Called with the name in the middle, which may lie between two names. It goes on forever in both directions. */
  onPlace: (position: number) => void;
};

/** Turns the names. It goes on by itself until somebody uses it. */
export class Reel {
  private readonly loop = new Loop((ms) => this.step(ms / 1000));
  private readonly views: IntersectionObserver;
  private readonly leaving = new AbortController();
  private position = 0;
  private goal = 0;
  private timer = 0;
  private used = false;
  private still = false;
  private onScreen = false;
  /** The mouse was moved onto the names. Scrolling alone can also slide them under it, and mustn't get stuck here. */
  private aimed = false;
  private hovered = false;
  private wheel = 0;
  private wheelAt = 0;
  private drag: { startY: number; startPosition: number; y: number; at: number; speed: number; moved: boolean } | null = null;
  private justDragged = false;

  constructor(private readonly options: Options) {
    const { box } = options;
    const { signal } = this.leaving;
    box.addEventListener("pointerenter", (event) => (this.hovered = event.pointerType === "mouse"), { signal });
    box.addEventListener("pointerleave", () => (this.hovered = this.aimed = false), { signal });
    box.addEventListener("pointermove", (event) => {
      if (event.pointerType === "mouse" && (event.movementX || event.movementY)) this.aimed = true;
    }, { signal });
    box.addEventListener("wheel", this.onWheel, { signal, passive: false });
    box.addEventListener("keydown", this.onKey, { signal });
    box.addEventListener("pointerdown", this.onDown, { signal });
    addEventListener("pointermove", this.onDrag, { signal });
    addEventListener("pointerup", this.onDrop, { signal });
    addEventListener("pointercancel", this.onDrop, { signal });
    addEventListener("scroll", () => (this.aimed = false), { signal, passive: true });
    this.views = new IntersectionObserver((entries) => {
      this.onScreen = entries[entries.length - 1].isIntersecting;
      this.waitForNext();
    });
    this.views.observe(box);
  }

  destroy() {
    this.leaving.abort();
    this.views.disconnect();
    this.loop.stop();
    clearTimeout(this.timer);
  }

  setStill(still: boolean) {
    this.still = still;
    if (still) this.jump();
    this.waitForNext();
  }

  /** Turns to a name that somebody chose. */
  turnTo(position: number) {
    if (this.justDragged) return;
    this.used = true;
    this.go(position);
  }

  turnBy(names: number) {
    this.turnTo(Math.round(this.goal) + names);
  }

  private go(position: number) {
    this.goal = position;
    if (this.still) this.jump();
    else this.loop.wake();
  }

  private jump() {
    this.position = this.goal = Math.round(this.goal);
    this.options.onPlace(this.position);
  }

  private step(seconds: number) {
    if (this.drag?.moved) return "none";
    this.position += (this.goal - this.position) * (1 - Math.exp(-seconds * 8.5));
    const arrived = Math.abs(this.goal - this.position) < 0.002;
    if (arrived) this.position = this.goal;
    this.options.onPlace(this.position);
    if (!arrived) return "every";
    this.waitForNext();
    return "none";
  }

  private waitForNext() {
    clearTimeout(this.timer);
    if (this.used || this.still || !this.onScreen) return;
    this.timer = window.setTimeout(() => {
      // It doesn't turn away under somebody's mouse or keyboard.
      if (this.hovered || this.drag || this.options.box.matches(":focus-visible")) this.waitForNext();
      else this.go(Math.round(this.goal) + 1);
    }, REST);
  }

  private readonly onWheel = (event: WheelEvent) => {
    if (!this.aimed || event.ctrlKey) return;
    event.preventDefault();
    const now = performance.now();
    if (now - this.wheelAt > 260) this.wheel = 0;
    this.wheelAt = now;
    this.wheel += event.deltaMode ? event.deltaY * 34 : event.deltaY;
    const names = Math.trunc(this.wheel / WHEEL_STEP);
    if (!names) return;
    this.wheel = 0;
    this.turnBy(Math.max(-2, Math.min(2, names)));
  };

  private readonly onKey = (event: KeyboardEvent) => {
    const names = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!names) return;
    event.preventDefault();
    this.turnBy(names);
  };

  private readonly onDown = ({ clientY, button }: PointerEvent) => {
    if (button) return;
    this.justDragged = false;
    this.drag = { startY: clientY, startPosition: this.position, y: clientY, at: performance.now(), speed: 0, moved: false };
  };

  /** CSS pixels from one name to the next */
  private get gap() {
    return this.options.box.clientHeight / 5;
  }

  private readonly onDrag = ({ clientY }: PointerEvent) => {
    const { drag } = this;
    if (!drag) return;
    const way = clientY - drag.startY;
    if (!drag.moved && Math.abs(way) < 6) return;
    if (!drag.moved) {
      drag.moved = this.used = true;
      this.options.box.dataset.dragged = "";
    }
    const now = performance.now();
    drag.speed = drag.speed * 0.6 + (0.4 * (drag.y - clientY)) / Math.max(1, now - drag.at);
    drag.y = clientY;
    drag.at = now;
    this.position = this.goal = drag.startPosition - way / this.gap;
    this.options.onPlace(this.position);
  };

  private readonly onDrop = () => {
    const { drag } = this;
    this.drag = null;
    if (!drag?.moved) return;
    delete this.options.box.dataset.dragged;
    // The click that follows a drag doesn't choose a name.
    this.justDragged = true;
    setTimeout(() => (this.justDragged = false));
    // After a rest, the last speed no longer counts.
    const glide = performance.now() - drag.at > 80 ? 0 : (drag.speed * GLIDE) / this.gap;
    this.go(Math.round(this.position + glide));
  };
}
