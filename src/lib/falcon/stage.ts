import { JERKY_FRAME, Loop } from "@/lib/river/loop";
import { River } from "@/lib/river/river";
import { riverTime, valleyBanks } from "@/lib/river/valley-river";
import { UPRIGHT } from "@/lib/river/clearing-rivers";
import type { Canvas } from "@/lib/river/shapes";
import { drawFalcon, type Pose } from "./bird";
import { drawFeather, drawWisps, trackFeathers } from "./feathers";
import type { IconName } from "./icons";
import { Dice, eased, mixed, sliver } from "./ink";
import { beatsAt, boxAt, chasePose, closeUp, easeOut, fallen, passPose, PICKABLE, scenes, speedAt, type Clock } from "./story";
import { drawUpperRiver, SCENE, World, type Frame } from "./world";

/** This matches the `tall` variant in globals.css. */
const TALL = "(max-aspect-ratio: 1/1)";
/** Tall windows get a simpler scene that needs less scrolling. This matches the height of .falcon-track there. */
const TALL_PACE = 1.5;
/** Sharper than this costs more time than it shows. */
const MAX_PIXELS = 4_500_000;
/** How far the picture softens on slow devices */
const SOFTEST = 0.64;
/** The view starts out a bit farther away than it ends. */
const FAR_ZOOM = 0.82;

/** Where each feather hangs. In wide windows that's a spot of the scene, and in tall ones it counts from the falcon's middle. */
const hanging = {
  wide: [[930, 352], [1206, 330], [1492, 372], [792, 636], [872, 912], [1172, 884]],
  tall: [[-400, -300], [-10, -370], [330, -280], [-400, 260], [-70, 400], [290, 330]],
};

/** How each feather comes loose: where on the falcon, how far its path bows, and how it tumbles */
const falls = [
  { from: [1256, 581], bow: [260, -190], spin: 1.4, flip: 2 },
  { from: [1317, 586], bow: [330, -230], spin: -1.1, flip: -3 },
  { from: [1402, 611], bow: [250, -140], spin: 1.9, flip: 3 },
  { from: [950, 713], bow: [230, 40], spin: -1.6, flip: 2 },
  { from: [1048, 787], bow: [250, 160], spin: 1.2, flip: -2 },
  { from: [1268, 796], bow: [280, 150], spin: -2.1, flip: 3 },
];

/** The falcon's middle in the scene, and how many units of the scene one of its own is long */
const FALCON = { x: 1207, y: 696, size: 2.443 };

const list = <T>(seed: number, count: number, make: (dice: Dice, i: number) => T) => {
  const dice = new Dice(seed);
  return Array.from({ length: count }, (_, i) => make(dice, i));
};
const gusts = list(63, 16, (dice) => ({
  y: dice.roll(0.08, 0.92),
  length: dice.roll(0.3, 0.8),
  half: dice.roll(2, 5),
  behind: dice.roll(-0.3, 0.5),
}));
const strays = list(64, 9, (dice) => ({
  y: dice.roll(0.15, 0.85),
  behind: dice.roll(0.18, 0.75),
  size: dice.roll(0.16, 0.34),
  phase: dice.roll(0, 9),
}));

/** Where a feather hangs, in CSS pixels, for the button over it */
export type FeatherSpot = { x: number; y: number; length: number; width: number; angle: number };

type Options = {
  /** Scrolls past while the picture stays put. */
  track: HTMLElement;
  /** Covers the window, and also what phones hide behind their toolbar */
  view: HTMLCanvasElement;
  /** Lies over About too, for the falcon's first pass */
  overlay: HTMLCanvasElement;
  /** As tall as the part of the window that is always visible */
  screen: HTMLElement;
  box: HTMLElement;
  /** Each feather's picture, in the order of the tracks */
  icons: IconName[];
  onLayout: (spots: FeatherSpot[]) => void;
  /** Whether the feathers can be picked */
  onPickable: (pickable: boolean) => void;
};

type Layout = {
  tall: boolean;
  width: number;
  height: number;
  /** Canvas pixels in one CSS pixel */
  pixels: number;
  /** CSS pixels in one unit of the scene, once the view has closed in, and where the scene's corner is then */
  scale: number;
  x: number;
  y: number;
  /** The same for the falcon and its feathers. Tall windows draw them smaller than the scene. */
  actors: { scale: number; x: number; y: number };
  river: River;
  riverUnit: number;
};

/** Runs the canvases of the Tracks section: the falcon's pass over About, the chase, and the feathers that tear off. */
export class FalconStage {
  /** While the flight through the forest runs, it asks for each frame itself, and draws the falcon. */
  private lent = false;
  /** The falcon's pose, and where its middle is in CSS pixels */
  private falcon: { pose: Pose; x: number; y: number; scale: number } | null = null;
  private readonly context: Canvas;
  private readonly overlayContext: Canvas;
  private readonly loop = new Loop((ms) => this.step(ms));
  private readonly cleanup = new AbortController();
  private world: { drawing: World; resolution: number } | null = null;
  private layout: Layout | null = null;
  /** Where the story is. It eases after the scroll. */
  private story: number | null = null;
  private clock: Clock = { time: 0, beat: 0.1, travelled: 0 };
  /** How far the view has flown along the upper river, in river widths */
  private alongRiver = 0;
  private near = false;
  private onScreen = false;
  private picked: number | null = null;
  private pickable: boolean | null = null;
  /** For visitors who ask for less motion */
  private still = false;
  /** Slow devices get a softer picture instead of a jerky one, but only while everything rushes by. */
  private quality = 1;
  private slowFrames = 0;

  constructor(private readonly options: Options) {
    const { view, overlay, track } = options;
    this.context = view.getContext("2d", { alpha: false })!;
    this.overlayContext = overlay.getContext("2d")!;
    const { signal } = this.cleanup;

    const resizes = new ResizeObserver(() => this.layOut());
    // Drawing the scenery takes a moment, so it's ready before the visitor gets here.
    const views = new IntersectionObserver(
      (entries) => {
        this.near = entries[entries.length - 1].isIntersecting;
        if (!this.near) return;
        if (!this.layout) resizes.observe(view);
        this.wake();
      },
      { rootMargin: "150% 0px" },
    );
    views.observe(track);
    window.addEventListener("scroll", () => this.near && this.wake(), { signal, passive: true });
    signal.addEventListener("abort", () => {
      resizes.disconnect();
      views.disconnect();
      this.loop.stop();
    });
  }

  /** Whether the falcon has done everything it does before the view flies on from here */
  get settled() {
    return this.story !== null && this.story > scenes.box[1];
  }

  /** Hands the falcon over to the flight, or takes it back. */
  lend(lent: boolean) {
    if (this.lent === lent) return;
    this.lent = lent;
    if (!lent) this.slide(0);
    this.wake();
  }

  /** Seconds and wing beats, for the falcon in the forest */
  get now(): Clock {
    return this.clock;
  }

  /** One frame of the valley without the falcon, moved to the left as the view turns away from it. Returns the falcon. */
  drawValley(slide: number) {
    this.slide(slide);
    this.draw();
    return this.falcon;
  }

  private slide(by: number) {
    this.options.view.style.translate = this.options.screen.style.translate = by ? `${-by}px` : "";
  }

  destroy() {
    this.cleanup.abort();
  }

  wake = () => {
    if (this.layout && !this.cleanup.signal.aborted) this.loop.wake();
  };

  setStill(still: boolean) {
    this.still = still;
    this.wake();
  }

  /** Turns a feather gold. */
  pick(index: number | null) {
    this.picked = index;
    this.wake();
  }

  private layOut() {
    const { view, overlay, screen, box, onLayout } = this.options;
    const { clientWidth: width, clientHeight: height } = view;
    if (!width || !height) return;
    const sharpest = Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (width * height)));
    const pixels = sharpest * this.quality;
    for (const canvas of [view, overlay]) {
      canvas.width = Math.round(width * pixels);
      canvas.height = Math.round(height * pixels);
    }

    const tall = matchMedia(TALL).matches;
    const visible = screen.clientHeight;
    let scale = Math.min(width / SCENE.width, height / SCENE.height);
    let [x, y] = [(width - SCENE.width * scale) / 2, (height - SCENE.height * scale) / 2];
    let actors = { scale, x, y };
    if (tall) {
      scale = (height / SCENE.height) * 0.84;
      y = height - SCENE.height * scale;
      const size = Math.min(width / 1150, (visible * 0.5) / 900);
      const middle = visible * 0.71;
      actors = { scale: size, x: width / 2 - (FALCON.x - 50) * size, y: middle - FALCON.y * size };
      x = width / 2 - FALCON.x * scale;
    } else {
      // In small windows the box takes up more of the scene, so the falcon and its feathers make room.
      const clear = box.offsetLeft + box.offsetWidth * 1.16 - 640 * scale;
      actors.x = Math.max(x, Math.min(clear, width - 1720 * scale));
    }

    const upright = matchMedia(UPRIGHT).matches;
    // About's picture uses these same units. They match --unit in globals.css.
    const [riverWidth, riverUnit] = upright ? [780, Math.min(width / 780, 0.72)] : [1920, Math.min(width / 1920, 1.1)];
    const stretch = width / riverUnit / riverWidth;
    const banks = upright ? valleyBanks.upright : valleyBanks.wide;
    const river = new River(banks.map(([ax, ay, bx, by]) => [ax * stretch, ay, bx * stretch, by]));
    this.layout = { tall, width, height, pixels, scale, x, y, actors, river, riverUnit };

    const resolution = Math.min(1.5, Math.max(0.6, Math.round(scale * sharpest * 8) / 8));
    if (this.world?.resolution !== resolution) this.world = { drawing: new World(resolution), resolution };

    onLayout(
      trackFeathers.map(({ length, width: across, angle }, i) => {
        const [spotX, spotY] = this.spotOf(i);
        const size = actors.scale * this.featherSize;
        return {
          x: actors.x + spotX * actors.scale,
          y: actors.y + spotY * actors.scale,
          length: length * size,
          width: across * size,
          angle,
        };
      }),
    );
    // Resizing cleared the canvases, so draw before the browser shows them.
    this.follow(0);
    this.draw();
    this.wake();
  }

  private spotOf(index: number) {
    if (!this.layout!.tall) return hanging.wide[index];
    const [x, y] = hanging.tall[index];
    return [FALCON.x + x, FALCON.y + y];
  }

  private get featherSize() {
    return this.layout!.tall ? 0.95 : 1;
  }

  /** Moves the story toward where the page has scrolled. Returns whether it's still on its way. */
  private follow(seconds: number) {
    const { track, view } = this.options;
    const { top, bottom } = track.getBoundingClientRect();
    const windows = -top / view.clientHeight;
    this.onScreen = this.near && windows > -1.05 && bottom > 0;
    if (this.still) {
      this.story = scenes.end;
      return false;
    }
    const pace = windows > 0 && this.layout!.tall ? TALL_PACE : 1;
    const goal = Math.max(-1.2, Math.min(scenes.end, windows * pace));
    if (this.story === null || Math.abs(goal - this.story) < 0.0004) this.story = goal;
    // This keeps up with the wheel, and smooths out its steps.
    else this.story += (goal - this.story) * (1 - Math.exp(-seconds * 9));
    return this.story !== goal;
  }

  private step(ms: number) {
    const seconds = ms / 1000;
    const following = this.follow(seconds);
    if (!this.still) {
      const story = this.story!;
      this.clock.time += seconds;
      this.clock.beat += seconds * beatsAt(story);
      this.clock.travelled += seconds * speedAt(story);
      // While About is on screen the river stays with it.
      this.alongRiver += (seconds * speedAt(story) * eased(-0.12, 0.2, story)) / 200;
      this.watchSpeed(ms);
    }
    if (!this.onScreen) return "none";
    if (this.lent) return "every";
    this.draw();
    return following || !this.still ? "every" : "none";
  }

  private watchSpeed(ms: number) {
    // Once the box is open there's time to look closely, so the picture is sharp again.
    if (this.settled) {
      this.soften(1);
      return;
    }
    // The flight through the forest watches its own speed.
    if (this.lent) return;
    this.slowFrames = ms > JERKY_FRAME ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1);
    if (this.slowFrames >= 40) this.soften(Math.max(SOFTEST, this.quality * 0.8));
  }

  private soften(quality: number) {
    this.slowFrames = 0;
    if (this.quality === quality) return;
    this.quality = quality;
    this.layOut();
  }

  private draw() {
    const { layout, world, story } = this;
    if (!layout || !world || story === null) return;
    const { box, onPickable, track } = this.options;
    const pickable = story > PICKABLE;
    if (pickable !== this.pickable) onPickable((this.pickable = pickable));
    const { away, lean } = boxAt(story);
    box.style.transform = away || lean ? `translateX(${-away * (layout.tall ? 105 : 50)}cqw) skewX(${lean * -19}deg)` : "";
    track.toggleAttribute("data-landed", lean === 0);
    track.toggleAttribute("data-ready", true);

    this.drawScene(layout, world.drawing, story);
    this.drawPass(layout, story);
  }

  private drawScene(layout: Layout, world: World, story: number) {
    const { context: c, clock, still } = this;
    const { width, height, pixels, tall } = layout;
    // Tall windows keep still, and so does the picture for visitors who ask for less motion.
    const start = tall ? 1 : FAR_ZOOM;
    const zoom = mixed(start, 1, still ? 0 : closeUp(story));
    // The view closes in on this spot, by the falcon's wing.
    const [focusX, focusY] = [layout.x + 1080 * layout.scale, layout.y + 600 * layout.scale];
    const lookAt = ({ scale, x, y }: { scale: number; x: number; y: number }, close: number) => {
      const size = pixels * close * scale;
      c.setTransform(size, 0, 0, size, pixels * (focusX + (x - focusX) * close), pixels * (focusY + (y - focusY) * close));
    };

    lookAt(layout, zoom);
    const across = (at: number) => ((at - focusX) / zoom + focusX - layout.x) / layout.scale;
    const down = (at: number) => ((at - focusY) / zoom + focusY - layout.y) / layout.scale;
    const frame: Frame = { left: across(0), right: across(width), top: down(0), bottom: down(height) };
    const pose = chasePose(story, clock, FALCON.size);
    world.draw(c, frame, story, clock.travelled, pose && (pose.at[0] * FALCON.size * layout.actors.scale) / layout.scale);

    // The river from About sits at the top of the window until the view starts to close in.
    lookAt({ scale: layout.riverUnit, x: 0, y: 0 }, zoom / start);
    if (story < 1.2 || still) drawUpperRiver(c, layout.river, riverTime(still), this.alongRiver);

    lookAt(layout, zoom);
    world.drawAir(c, frame, story, clock.travelled, false);
    drawWisps(c, [frame.left, frame.right], clock.travelled, story);
    lookAt(layout.actors, zoom);
    this.falcon = pose && {
      pose,
      x: focusX + (layout.actors.x + FALCON.x * layout.actors.scale - focusX) * zoom,
      y: focusY + (layout.actors.y + FALCON.y * layout.actors.scale - focusY) * zoom,
      scale: layout.actors.scale * zoom,
    };
    if (pose && !this.lent) {
      c.save();
      c.translate(FALCON.x, FALCON.y);
      drawFalcon(c, pose);
      c.restore();
    }
    lookAt(layout, zoom);
    world.drawAir(c, frame, story, clock.travelled, true);
    lookAt(layout.actors, zoom);
    this.options.icons.forEach((icon, i) => this.drawFallingFeather(i, icon, story));
  }

  /** Torn off the falcon, thrown back by the wind, and stopped dead in midair */
  private drawFallingFeather(index: number, icon: IconName, story: number) {
    const part = fallen(story, index);
    if (!part) return;
    const { from, bow, spin, flip } = falls[index];
    const to = this.spotOf(index);
    const t = easeOut(part, 3);
    const [x, y] = [0, 1].map((k) => {
      const middle = (from[k] + to[k]) / 2 + (k ? bow[k] : -bow[k]);
      return (1 - t) ** 2 * from[k] + 2 * t * (1 - t) * middle + t * t * to[k];
    });
    drawFeather(this.context, index, {
      x,
      y,
      size: this.featherSize * mixed(0.28, 1, eased(0, 0.8, t)),
      time: this.clock.time,
      picked: this.picked === index,
      spin: spin * Math.PI * (1 - t),
      turn: flip * Math.PI * (1 - t),
      badge: { icon, radius: Math.min(37, trackFeathers[index].width * 0.33) * (this.layout!.tall ? 1.35 : 1) * eased(0.72, 1, t) },
    });
  }

  /** The first pass, drawn over the page in window pixels */
  private drawPass({ width, height, pixels }: Layout, story: number) {
    const { overlayContext: c, clock } = this;
    const { overlay } = this.options;
    const pose = this.still ? null : passPose(story, clock, Math.max(width / 600, height / 430));
    overlay.hidden = !pose;
    if (!pose) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, overlay.width, overlay.height);
    c.setTransform(pixels, 0, 0, pixels, 0, 0);
    const { part, at, distance, zoom } = pose;
    const x = width / 2 + (at[0] * zoom * distance) / (distance - at[2]);
    const drawGusts = (inFront: boolean) => {
      const strength = eased(0.1, 0.35, part) * (1 - eased(0.86, 1, part));
      if (!strength) return;
      gusts.forEach((gust, i) => {
        if ((i % 3 === 0) !== inFront) return;
        const length = width * gust.length * strength;
        const start = x - length - width * gust.behind * 0.5 + Math.sin(clock.time * 9 + i) * 14;
        sliver(c, start, height * gust.y, length, gust.half * (width / 1500 + 0.35), i % 4 ? "#fff6e6" : "#dcf0f6", 0.3);
      });
    };
    drawGusts(false);
    c.save();
    c.translate(width / 2, height * 0.47);
    drawFalcon(c, pose);
    c.restore();
    drawGusts(true);
    // Feathers pulled along behind it
    strays.forEach(({ y, behind, size, phase }, i) => {
      const spot = x - width * (behind + 0.12);
      if (spot < -80 || spot > width + 80) return;
      drawFeather(c, i % 6, {
        x: spot,
        y: height * y + 30 * Math.sin(spot / 170 + phase),
        size: ((size * width) / 1440) * eased(0.12, 0.3, part),
        time: clock.time,
        spin: spot / 190 + phase,
        turn: spot / 120,
      });
    });
  }
}
