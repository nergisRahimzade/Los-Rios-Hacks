import { drawFalcon } from "@/lib/falcon/bird";
import { Camera } from "@/lib/falcon/camera";
import { Dice, eased, mixed, sliver } from "@/lib/falcon/ink";
import type { FalconStage } from "@/lib/falcon/stage";
import { JERKY_FRAME } from "@/lib/river/loop";
import type { Canvas } from "@/lib/river/shapes";
import { drawForest, drawNearTrunk, END, nearTrunk, way, type Look } from "./forest";

/** How long the flight takes, in seconds */
const SECONDS = 3;
/** The way back is only a reminder, so it goes faster. */
const BACK = 1.8;
/** How many windows of the page lie between the two sections. The heights of .falcon-track in globals.css match. */
const GAP = 0.6;

/** Parts of the flight, from 0 to 1 */
const parts = {
  /** The view swings around behind the falcon, and slips over the back of its head into its place. */
  dive: [0, 0.29],
  /** The falcon pulls ahead. */
  leave: [0.57, 0.94],
  /** The far end of the forest gives way to the page. */
  open: [0.795, 0.89],
  /** The last tree gives way to the panther's. */
  land: [0.897, 0.957],
} as const;
/** The part of the dive when the view has turned to the forest */
const TURNED = 0.62;
/** Under the forest, the page waits at the end of Tracks before this, and at the top of Get involved after it. */
const SWITCH = 0.74;

/** A hand on the wheel or the screen still counts for this long, in milliseconds. */
const BY_HAND = 400;
/** A falcon that is still on its way gets this long to arrive, in milliseconds. */
const PATIENCE = 600;
/** Keys that scroll the page a little */
const SCROLL_KEYS = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", " "];
/** More than this takes more time than it shows. */
const MAX_PIXELS = 3_600_000;
/** How far the picture softens on slow devices */
const SOFTEST = 0.64;

type Falcon = NonNullable<ReturnType<FalconStage["drawValley"]>>;

/**
 * How far the view has flown for every part of the flight. It picks up speed behind the falcon, holds it through the
 * trees, and slows down at the end.
 */
const flown = (() => {
  const speed = (part: number) => eased(0.1, 0.35, part) * (1 - eased(0.57, 0.95, part));
  const steps = [0];
  for (let i = 1; i <= 1000; i++) steps.push(steps[i - 1] + speed((i - 0.5) / 1000));
  return (part: number) => {
    const at = Math.min(999.999, part * 1000);
    const i = Math.floor(at);
    return (END * mixed(steps[i], steps[i + 1], at - i)) / steps[1000];
  };
})();

const spread = new Dice(12);
const dashes = Array.from({ length: 26 }, (_, i) => ({
  angle: ((i + spread.roll(0.1, 0.9)) / 26) * Math.PI * 2,
  phase: spread.roll(),
  long: spread.roll(0.6, 1.2),
}));

const through = ([from, to]: readonly [number, number], value: number) =>
  Math.max(0, Math.min(1, (value - from) / (to - from)));

type Options = {
  /** Covers the window during the flight */
  canvas: HTMLCanvasElement;
  /** The section before it, and the part of that which stays put */
  track: HTMLElement;
  view: HTMLElement;
  /** The picture of the section after it */
  forest: HTMLElement;
};

/**
 * The flight from Tracks to Get involved. Scrolling into it only starts it. From then on it plays by the clock
 * while the page waits, so it looks the same however hard someone scrolls. Links and the scrollbar pass it by.
 */
export class Flight {
  private readonly c: Canvas;
  private readonly cleanup = new AbortController();
  private stage: FalconStage | null = null;
  private part = 0;
  /** Which way it plays: 1 is on, -1 is back, and 0 is not at all */
  private going = 0;
  private waited = 0;
  /** Set while the page can't be scrolled */
  private held: AbortController | null = null;
  private frame = 0;
  private last = 0;
  private lastY = scrollY;
  /** When someone last scrolled by hand */
  private byHand = -Infinity;
  /** Slow devices get a softer picture instead of a jerky one. */
  private quality = 1;
  private slowFrames = 0;

  constructor(private readonly options: Options) {
    const { canvas, track, forest } = options;
    this.c = canvas.getContext("2d")!;
    const { signal } = this.cleanup;
    const touch = () => (this.byHand = performance.now());
    window.addEventListener("wheel", touch, { signal, passive: true });
    window.addEventListener("touchmove", touch, { signal, passive: true });
    window.addEventListener("keydown", ({ key }) => SCROLL_KEYS.includes(key) && touch(), { signal });
    window.addEventListener("scroll", this.follow, { signal, passive: true });
    window.addEventListener("resize", this.follow, { signal });
    // A link takes the visitor somewhere else, so the flight is over.
    window.addEventListener("click", () => this.passBy(), { signal, capture: true });
    // The keyboard goes through the page in order, and lands on what the flight hides.
    track.addEventListener("focusin", () => this.part > 0 && this.finish(0), { signal });
    forest.addEventListener("focusin", () => this.part < 1 && this.finish(1), { signal });
    this.part = scrollY >= this.end - 1 ? 1 : 0;
    this.draw();
  }

  destroy() {
    this.cleanup.abort();
    cancelAnimationFrame(this.frame);
    this.part = 0;
    this.draw();
    this.options.forest.removeAttribute("data-covered");
    this.hold(false);
  }

  /** The falcon loads apart from this, and lends itself to the flight. */
  meet(stage: FalconStage | null) {
    this.stage = stage;
    if (stage) this.draw();
  }

  /** The top of Get involved, as a place on the page */
  private get end() {
    return Math.ceil(this.options.forest.getBoundingClientRect().top + scrollY);
  }

  /** Where Tracks has shown everything */
  private get start() {
    return Math.floor(this.end - GAP * this.options.view.clientHeight);
  }

  private passBy() {
    this.byHand = -Infinity;
    if (this.held) this.finish(this.going > 0 ? 1 : 0);
  }

  /** Goes to one end of the flight at once. */
  private finish(part: 0 | 1) {
    cancelAnimationFrame(this.frame);
    this.going = 0;
    this.part = part;
    this.jump(part ? this.end : this.start);
    this.hold(false);
    this.draw();
  }

  private jump(y: number) {
    if (Math.abs(scrollY - y) >= 1) scrollTo({ top: y, behavior: "instant" });
    this.lastY = scrollY;
  }

  /** Keeps the page where it is under the forest, or lets go of it. */
  private hold(hold: boolean) {
    if (Boolean(this.held) === hold) return;
    this.held?.abort();
    this.held = hold ? new AbortController() : null;
    // This also stops a page that glides on after a flick. Where hiding the scrollbar would shift the page, it stays.
    const root = document.documentElement;
    root.toggleAttribute("data-flying", hold && innerWidth === root.clientWidth);
    if (!this.held) return;
    const block = (event: Event) => event.cancelable && event.preventDefault();
    const options = { signal: this.held.signal, passive: false };
    window.addEventListener("wheel", block, options);
    window.addEventListener("touchmove", block, options);
    window.addEventListener(
      "keydown",
      (event) => {
        const onControl = event.target instanceof Element && event.target.closest("a, button, input");
        if (SCROLL_KEYS.includes(event.key) && !onControl) block(event);
      },
      options,
    );
  }

  /** The page has scrolled. */
  private follow = () => {
    if (this.going) return;
    const y = scrollY;
    const moved = y - this.lastY;
    this.lastY = y;
    const now = performance.now();
    if (now - this.byHand > BY_HAND) {
      // Something else moved the page, so it just shows the section that is there.
      const part = y >= this.end - 1 ? 1 : 0;
      if (part === this.part) return;
      this.part = part;
      this.draw();
      return;
    }
    // A flick goes on after the finger has left.
    if (moved) this.byHand = now;
    if (moved > 0 && this.part < 1 && y > this.start + 1) this.takeOff(1);
    else if (moved < 0 && this.part > 0 && y < this.end - 1) this.takeOff(-1);
  };

  private takeOff(way: 1 | -1) {
    this.going = way;
    this.waited = 0;
    this.quality = 1;
    this.slowFrames = 0;
    this.last = performance.now();
    this.hold(true);
    this.jump(way > 0 ? this.start : this.end);
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    const ms = Math.max(0, now - this.last);
    this.last = now;
    const landing = this.going > 0 ? 1 : 0;
    if (landing && !this.part && this.stage && !this.stage.settled && this.waited < PATIENCE) {
      this.waited += ms;
      this.jump(this.start);
    } else {
      // After a slow frame it goes on from where it was, so nothing gets skipped.
      const seconds = (Math.min(ms, 34) / 1000) * (landing ? 1 : BACK);
      this.part = Math.max(0, Math.min(1, this.part + (this.going * seconds) / SECONDS));
      if (this.held) this.jump(this.part < SWITCH ? this.start : this.end);
      // Visitors can scroll on while the falcon still fades out of sight.
      if (landing ? this.part >= parts.land[1] : !this.part) this.hold(false);
      this.watchSpeed(ms);
      this.draw();
    }
    if (this.part !== landing) this.frame = requestAnimationFrame(this.tick);
    else {
      this.going = 0;
      this.lastY = scrollY;
    }
  };

  private watchSpeed(ms: number) {
    this.slowFrames = ms > JERKY_FRAME ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 0.5);
    if (this.slowFrames < 8) return;
    this.quality = Math.max(SOFTEST, this.quality * 0.8);
    this.slowFrames = 0;
  }

  private draw() {
    const { c, part, stage } = this;
    const { canvas, track, forest } = this.options;
    const flying = part > 0 && part < 1;
    const dive = through(parts.dive, part);
    canvas.hidden = !flying;
    forest.toggleAttribute("data-covered", part < parts.land[0]);
    track.toggleAttribute("data-gone", dive >= TURNED);
    stage?.lend(part > 0);
    if (!flying) return;

    const { clientWidth: width, clientHeight: height } = canvas;
    const pixels = Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (width * height))) * this.quality;
    if (canvas.width !== Math.round(width * pixels) || canvas.height !== Math.round(height * pixels)) {
      canvas.width = Math.round(width * pixels);
      canvas.height = Math.round(height * pixels);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    if (!stage || dive === 1) {
      this.drawForest(width, height, pixels);
      return;
    }

    // The view turns to the right, from the valley to the forest. A trunk passes close by, over the edge between them.
    const swing = eased(0, TURNED, dive);
    const trunk = nearTrunk(width, height);
    const edge = mixed(width + trunk, -trunk, swing);
    const falcon = stage.drawValley(Math.max(0, width - edge));
    if (edge < width) {
      c.save();
      c.setTransform(pixels, 0, 0, pixels, 0, 0);
      c.beginPath();
      c.rect(Math.max(0, edge), 0, width, height);
      c.clip();
      this.drawForest(width, height, pixels, -0.95 * (1 - swing));
      c.restore();
    }
    if (swing < 1) drawNearTrunk(c, width, height, pixels, edge);
    if (falcon) this.drawDive(falcon, dive, width, height, pixels);
  }

  /** The falcon of Tracks, while the view swings around behind it, closes in on its head, and slips over it */
  private drawDive(falcon: Falcon, dive: number, width: number, height: number, pixels: number) {
    const { c } = this;
    const turn = eased(0, TURNED, dive);
    const pose = {
      ...falcon.pose,
      yaw: mixed(falcon.pose.yaw, -Math.PI / 2, turn),
      pitch: mixed(falcon.pose.pitch, 0.82, turn),
      roll: falcon.pose.roll * (1 - turn),
    };
    const closer = Math.exp(
      Math.log((width * 1.05 + height * 0.5) / (falcon.scale * 113)) * eased(0.12, 1.12, dive) ** 1.5,
    );
    const scale = falcon.scale * closer;
    // The back of the head comes to the middle of the window, and then sinks below it.
    const [headX, headY] = new Camera({ ...pose, roll: pose.roll * 0.2 }).see([1088, 283, 0]);
    const middle = eased(0, 0.55, dive);
    const x = mixed(falcon.x + headX * falcon.scale, width / 2, middle);
    const y =
      mixed(falcon.y + headY * falcon.scale, height * 0.52, middle) + height * 1.1 * through([0.66, 1], dive) ** 1.7;
    c.setTransform(pixels * scale, 0, 0, pixels * scale, pixels * (x - headX * scale), pixels * (y - headY * scale));
    drawFalcon(c, pose);
  }

  /** The falcon ahead of the view: how far ahead, and drawn from behind */
  private bird(z: number, part: number): Look["bird"] {
    const { stage } = this;
    const t = through(parts.leave, part);
    if (!t || t >= 1 || !stage) return undefined;
    const { time, beat } = stage.now;
    const ahead = 0.55 + 2.6 * eased(0, 0.3, t) + 30 * t ** 2.6;
    const at = z + ahead;
    // It comes up from below, straightens out ahead of the view, and climbs into the light.
    const y = way.y(z) - 1.5 * (1 - eased(0, 0.24, t)) - 0.1 + 24 * eased(0.45, 1.05, t) ** 1.6;
    return {
      z: at,
      y,
      x: way.x(at) + 0.9 * eased(0.4, 1, t) * (1 + 3 * t),
      draw: ({ scale, turn }) => {
        drawFalcon(this.c, {
          at: [0, 0, 0],
          distance: 1000,
          zoom: scale / 306,
          yaw: -Math.PI / 2 + turn + 0.25 * eased(0.5, 1, t),
          pitch: mixed(0.28, 0.02, eased(0.3, 0.9, t)),
          roll: 0,
          tail: 0,
          // Its lean is a turn of the whole drawing, because it flies straight away from the view.
          beat: beat * 1.15,
          power: 0.9,
          time,
          wind: 1,
        });
      },
    };
  }

  /** The forest from where the flight is now. `aside` turns the view, in radians. */
  private drawForest(width: number, height: number, pixels: number, aside = 0) {
    const { part, c } = this;
    const z = flown(part);
    const look: Look = {
      width,
      height,
      pixels,
      way,
      z,
      aside,
      horizon: 0.55 + 0.75 * eased(0.69, 0.932, part) ** 1.3,
      backdrop: 1 - through(parts.open, part),
      home: 1 - eased(...parts.land, part),
      bird: this.bird(z, part),
    };
    drawForest(c, look);
    this.drawDashes(width, height, pixels, z, eased(0.2, 0.38, part) * (1 - eased(0.59, 0.71, part)));
  }

  /** Lines in the wind, away from where the view is heading */
  private drawDashes(width: number, height: number, pixels: number, z: number, strength: number) {
    if (strength <= 0) return;
    const { c } = this;
    const reach = Math.hypot(width, height) / 2;
    for (const { angle, phase, long } of dashes) {
      const at = (phase + z * 0.13) % 1;
      const from = reach * (0.5 + 0.75 * at ** 2);
      c.setTransform(pixels, 0, 0, pixels, (pixels * width) / 2, pixels * height * 0.52);
      c.rotate(angle);
      c.globalAlpha = strength * Math.min(1, at * 4);
      sliver(c, from, 0, reach * 0.3 * long * (0.3 + at), 1 + 3 * at, "#fff6e6", 0.7);
    }
    c.globalAlpha = 1;
  }
}
