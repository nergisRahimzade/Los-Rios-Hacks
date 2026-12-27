import { PageHold, SCROLL_KEYS } from "@/lib/page-hold";
import { clamp01 } from "@/lib/river/shapes";
import { END, START, WHIP } from "./route";

/** The way back up is only a reminder, so it goes faster. */
const BACK = 3;
/** A hand on the wheel or the screen still counts for this long, in milliseconds. */
const BY_HAND = 400;
/** After a slower frame than this, in seconds, the flight goes on from where it was, so nothing gets skipped. */
const LONGEST = 0.05;
/** These take the visitor somewhere else, so they skip the rest of the flight. */
const SKIP_KEYS = ["Escape", "Tab", "Home", "End"];

/**
 * The clock of the hawk's flight. One scroll down from the hero starts it. From then on it plays by itself while the
 * page waits, and ends with the stats. Scrolling up from there plays it backwards. Links and the scrollbar pass it by.
 */
export class Ride {
  /** Seconds into the flight */
  at = START;
  /** How far the hawk has come to rest in its last pose, 0 to 1 */
  calm = 0;
  /** Which way it plays: 1 is on, -1 is back, and 0 is not at all */
  private going = 0;
  private readonly hold = new PageHold();
  private lastY = scrollY;
  /** When someone last scrolled by hand */
  private byHand = -Infinity;
  private still = false;

  constructor(
    /** Scrolls past while the picture stays put. */
    private readonly track: HTMLElement,
    private readonly view: HTMLElement,
    signal: AbortSignal,
  ) {
    const touch = () => (this.byHand = performance.now());
    window.addEventListener("wheel", touch, { signal, passive: true });
    window.addEventListener("touchmove", touch, { signal, passive: true });
    window.addEventListener("scroll", this.follow, { signal, passive: true });
    window.addEventListener("click", this.skip, { signal, capture: true });
    window.addEventListener(
      "keydown",
      ({ key }) => {
        if (SCROLL_KEYS.includes(key)) touch();
        else if (SKIP_KEYS.includes(key)) this.skip();
      },
      { signal },
    );
    signal.addEventListener("abort", () => this.hold.set(false));
    this.settle();
  }

  /** Whether it needs every frame */
  get busy() {
    return this.going !== 0;
  }

  /** Visitors who ask for less motion see the hero or the stats, and nothing in between. */
  setStill(still: boolean) {
    this.still = still;
    if (still && this.going) this.finish();
  }

  step(seconds: number) {
    if (this.going) {
      const passed = Math.min(seconds, LONGEST) * (this.going > 0 ? 1 : BACK);
      this.at = Math.max(START, Math.min(END, this.at + this.going * passed));
      if (this.at === (this.going > 0 ? END : START)) this.finish();
      else this.keepPlace();
    }
    this.calm = clamp01(this.calm + seconds * (this.at === END ? 0.7 : -8));
  }

  /** Where the hero starts, as a place on the page */
  private get top() {
    return Math.max(0, Math.floor(this.track.getBoundingClientRect().top + scrollY));
  }

  /** Where the stats show, just before the page scrolls on */
  private get bottom() {
    return Math.floor(this.track.getBoundingClientRect().bottom + scrollY - this.view.offsetHeight);
  }

  private jump(y: number) {
    if (Math.abs(scrollY - y) >= 1) scrollTo({ top: y, behavior: "instant" });
    this.lastY = scrollY;
  }

  /** Goes to the end it was heading for. */
  private finish() {
    const on = this.going > 0;
    this.going = 0;
    this.at = on ? END : START;
    this.jump(on ? this.bottom : this.top);
    this.hold.set(false);
  }

  private skip = () => {
    this.byHand = -Infinity;
    if (this.going) this.finish();
  };

  /** Shows the end of the flight that belongs to this place on the page. */
  private settle() {
    this.at = scrollY > (this.top + this.bottom) / 2 ? END : START;
  }

  /** The page has scrolled. */
  private follow = () => {
    if (this.going) return;
    const moved = scrollY - this.lastY;
    this.lastY = scrollY;
    const now = performance.now();
    if (this.still || now - this.byHand > BY_HAND) {
      this.settle();
      return;
    }
    // A flick goes on after the finger has left.
    if (moved) this.byHand = now;
    if (moved > 0 && this.at < END && scrollY > this.top + 1) this.takeOff(1);
    else if (moved < 0 && this.at > START && scrollY < this.bottom - 1) this.takeOff(-1);
  };

  private takeOff(way: 1 | -1) {
    this.going = way;
    this.hold.set(true);
    this.keepPlace();
  }

  /** The page's header and the edge of the next section show up at the bottom, which goes unseen while the camera whips around. */
  private keepPlace() {
    this.jump(this.at > WHIP + 0.15 ? this.bottom : this.top);
  }
}
