import { Flyover, type Placed } from "@/lib/flyover/flyover";
import { Ride } from "@/lib/flyover/ride";
import { START } from "@/lib/flyover/route";
import { PageHold } from "@/lib/page-hold";
import type { DropletName, DropletText } from "./droplets";
import { loadDisplayFont } from "./lettering";
import type { LinkStates } from "./link-states";
import { Loop } from "./loop";
import { openingTimes } from "./opening";
import { Scene, type LayerName, type Reach, type SceneLayout, type Scenery } from "./scene";
import { tallLayout } from "./tall-layout";
import { wideLayout } from "./wide-layout";

/** These match the `tall` and `long-river` variants in globals.css. */
export const TALL = "(max-aspect-ratio: 1/1)";
const LONG_RIVER = "(min-width: 64rem) and (min-aspect-ratio: 1001/1000)";
/** Smallest size of the word Menu, in CSS pixels */
const MENU_SIZE = 24;
/** Height of the page's header, in CSS pixels. It lies over the top of the hawk's scene. */
const HEADER = 96;
/** Sharper than this costs more time than it shows. */
const MAX_PIXELS = 4_500_000;

/** The page never waits longer than this for the opening, in milliseconds, even if the pictures are slow to arrive. */
const PATIENCE = 7000;
/** A scroll from before the page began to wait can still arrive for this long, in milliseconds. */
const LATE = 500;
/** The opening keeps to the clock on slow phones, but never skips more than this between two frames, in milliseconds. */
const LONGEST_SKIP = 250;

const dropletNames: DropletName[] = ["countdown", "applyBy", "apply"];

/** A link's box on the scene: middle and size in percent, and its tilt. */
export type Box = { name: string; left: number; top: number; width: number; height: number; angle: number };

/** One frame of the hawk's scene, in CSS pixels */
export type Frame = Placed & {
  /** The hawk is on its way, so the hero's own links are gone. */
  away: boolean;
};

type Options = {
  /** Scrolls past while the picture stays put. */
  track: HTMLElement;
  /** The first screen's picture. The canvas starts at its top left corner, and can reach farther down. */
  picture: HTMLElement;
  /** As tall as the window */
  screen: HTMLElement;
  canvas: HTMLCanvasElement;
  links: string[];
  states: LinkStates;
  text: DropletText;
  /** Whether the beds start dry and fill up */
  open: boolean;
  onLayout: (boxes: Box[]) => void;
  /** The droplets hang in their places, so they can be tapped. */
  onLanded: () => void;
  onOpened: () => void;
  onFrame: (frame: Frame) => void;
  /** The pictures or the font didn't arrive. */
  onError: () => void;
};

const pictures = new Map<string, Promise<HTMLImageElement>>();

function loadPicture(src: string) {
  let picture = pictures.get(src);
  if (!picture) {
    const image = new Image();
    image.src = src;
    picture = image.decode().then(() => image);
    // A picture that didn't arrive is asked for again next time.
    picture.catch(() => pictures.delete(src));
    pictures.set(src, picture);
  }
  return picture;
}

async function loadScenery({ layers }: SceneLayout) {
  const names = Object.keys(layers) as LayerName[];
  const images = await Promise.all(names.map((name) => loadPicture(layers[name].src)));
  return Object.fromEntries(names.map((name, i) => [name, images[i]])) as Scenery;
}

/** Runs the hero's canvas: the opening, the slow flow, the links and droplets on it, and the hawk's scene after it. */
export class HeroStage {
  private readonly context: CanvasRenderingContext2D;
  private readonly loop = new Loop((ms) => this.step(ms));
  private readonly cleanup = new AbortController();
  private scene: Scene | null = null;
  private scenery: Scenery | null = null;
  private flyover: Flyover | null = null;
  private reach: Reach = { floor: 0, height: 0 };
  /** Canvas pixels, and CSS pixels, in one unit of the scene */
  private scale = 1;
  private unit = 1;
  /** The clock of the hawk's flight. It starts once there is something to show. */
  private ride: Ride | null = null;
  private time = 0;
  private opening: number | null;
  /** When the opening last moved on */
  private openingAt: number | null = null;
  private landed = false;
  /** The page waits until the rivers are full. */
  private readonly hold = new PageHold();
  private heldAt = -Infinity;
  private onScreen = true;
  private text: DropletText;
  /** For visitors who ask for less motion */
  private still = false;

  constructor(private readonly options: Options) {
    const { canvas, open, text, onError } = options;
    this.context = canvas.getContext("2d")!;
    this.opening = open ? 0 : null;
    this.text = text;

    const { signal } = this.cleanup;
    if (open) this.waitForRivers(signal);

    const resizes = new ResizeObserver(() => {
      this.layOut().catch(() => {
        this.hold.set(false);
        onError();
      });
    });
    resizes.observe(canvas);
    const views = new IntersectionObserver((entries) => {
      this.onScreen = entries[entries.length - 1].isIntersecting;
      if (this.onScreen) this.wake();
      else this.finish();
    });
    views.observe(canvas);
    window.addEventListener("scroll", this.scrolled, { signal, passive: true });
    window.addEventListener("scroll", () => this.onScreen && this.wake(), { signal, passive: true });
    signal.addEventListener("abort", () => {
      resizes.disconnect();
      views.disconnect();
      this.loop.stop();
    });
  }

  destroy() {
    this.cleanup.abort();
  }

  wake = () => {
    if (this.scene && !this.cleanup.signal.aborted) this.loop.wake();
  };

  setText(text: DropletText) {
    this.text = text;
    this.wake();
  }

  setStill(still: boolean) {
    this.still = still;
    this.ride?.setStill(still);
    if (still) this.finish();
    this.wake();
  }

  /** Holds the page for the opening. A page in a background tab has not begun to wait. */
  private waitForRivers(signal: AbortSignal) {
    let patience = 0;
    const wait = () => {
      clearTimeout(patience);
      if (!document.hidden) patience = window.setTimeout(this.finish, PATIENCE);
    };
    this.hold.set(true);
    this.heldAt = performance.now();
    this.scrolled();
    wait();
    document.addEventListener("visibilitychange", wait, { signal });
    signal.addEventListener("abort", () => {
      clearTimeout(patience);
      this.hold.set(false);
    });
  }

  /** The page has scrolled. A scroll from before the opening is taken back, and a link that goes elsewhere ends it. */
  scrolled = () => {
    if (this.opening === null || scrollY === 0) return;
    if (performance.now() - this.heldAt < LATE) scrollTo({ top: 0, behavior: "instant" });
    else if (scrollY > 10) this.finish();
  };

  /** Jumps to the full rivers. */
  finish = () => {
    this.hold.set(false);
    this.fill();
  };

  private fill() {
    if (this.opening === null) return;
    this.opening = null;
    this.land();
    this.options.onOpened();
    this.wake();
  }

  private land() {
    if (this.landed) return;
    this.landed = true;
    this.options.onLanded();
  }

  private async layOut() {
    const { canvas, picture, screen, links, onLayout } = this.options;
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    const tall = matchMedia(TALL).matches;
    const layout = tall ? tallLayout : wideLayout;
    const [scenery] = await Promise.all([loadScenery(layout), loadDisplayFont()]);
    // The page may have closed or changed size in the meantime.
    if (this.cleanup.signal.aborted || clientWidth !== canvas.clientWidth || clientHeight !== canvas.clientHeight) return;

    const pixels = Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (clientWidth * clientHeight)));
    canvas.width = Math.round(clientWidth * pixels);
    canvas.height = Math.round(clientHeight * pixels);
    const shape = picture.getBoundingClientRect();
    this.unit = shape.height / layout.height;
    this.scale = (this.unit * canvas.width) / clientWidth;
    const shown = matchMedia(LONG_RIVER).matches ? links : ["Menu"];
    this.scene = new Scene(
      this.context,
      layout,
      clientWidth / (this.unit * layout.width),
      shown,
      MENU_SIZE / this.unit,
    );
    this.scenery = scenery;
    this.reach = { floor: screen.clientHeight / this.unit, height: clientHeight / this.unit };
    this.flyover = new Flyover(this.scene, scenery, this.reach, HEADER / this.unit, this.context);
    if (!this.ride) {
      this.ride = new Ride(this.options.track, canvas, this.cleanup.signal);
      this.ride.setStill(this.still);
    }
    onLayout(this.boxes(this.scene));
    // Resizing cleared the canvas, so draw before the browser shows it.
    this.draw();
    this.wake();
  }

  private boxes({ words, width, layout: { height }, dropletBox }: Scene): Box[] {
    const x = (units: number) => (units / width) * 100;
    const y = (units: number) => (units / height) * 100;
    return [
      ...words.map((word) => ({
        name: word.text,
        left: x(word.center.x),
        top: y(word.center.y),
        width: x(word.width + word.gap * (words.length > 1 ? 0.8 : 0.3)),
        height: 5.4,
        angle: word.center.angle,
      })),
      ...dropletNames.map((name) => {
        const box = dropletBox(name);
        return {
          name,
          left: x(box.x + box.width / 2),
          top: y(box.y + box.height / 2),
          width: x(box.width),
          height: y(box.height),
          angle: 0,
        };
      }),
    ];
  }

  private step(ms: number) {
    const { states } = this.options;
    if (!this.still) this.time += ms / 1000;
    if (this.opening !== null) {
      const now = performance.now();
      this.opening += Math.min(LONGEST_SKIP, now - (this.openingAt ?? now - ms)) / 1000;
      this.openingAt = now;
      if (this.scene && this.opening >= this.scene.landed) this.land();
      if (this.opening >= openingTimes.end) {
        this.fill();
        // A flick from before the rivers were full doesn't send the hawk off.
        this.hold.letGo();
      }
    }
    const moving = states.step(ms, this.still);
    this.ride?.step(ms / 1000);
    this.draw();
    if (!this.onScreen) return "none";
    if (this.opening !== null || moving || this.ride?.busy) return "every";
    return this.still ? "none" : "some";
  }

  private draw() {
    const { scene, scenery, flyover, ride, context, scale, unit } = this;
    if (!scene || !scenery || !flyover || !ride) return;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    if (this.opening === null) {
      const { cards, title } = flyover.draw(context, ride.at, {
        time: this.time,
        calm: this.still ? 0 : ride.calm,
        text: this.text,
        linkState: this.options.states.get,
      });
      this.options.onFrame({
        away: ride.at > START,
        // The layout's units become pixels.
        title: title && [title[0], title[1], title[2], title[3], title[4] * unit, title[5] * unit],
        cards: cards.map((card) => ({ ...card, x: card.x * unit, y: card.y * unit })),
      });
      return;
    }
    scene.draw(
      context,
      scenery,
      {
        time: this.time,
        opening: this.opening,
        text: this.text,
        linkState: this.options.states.get,
      },
      this.reach,
    );
  }
}
