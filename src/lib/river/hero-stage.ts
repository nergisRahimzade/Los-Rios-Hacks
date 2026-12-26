import { Flyover, type Placed } from "@/lib/flyover/flyover";
import type { DropletName, DropletText } from "./droplets";
import { loadDisplayFont } from "./lettering";
import type { LinkStates } from "./link-states";
import { Loop } from "./loop";
import { openingTimes } from "./opening";
import { Scene, type LayerName, type Reach, type SceneLayout, type Scenery } from "./scene";
import { clamp01 } from "./shapes";
import { tallLayout } from "./tall-layout";
import { wideLayout } from "./wide-layout";

/** These match the `tall` and `long-river` variants in globals.css. */
const TALL = "(max-aspect-ratio: 1/1)";
const LONG_RIVER = "(min-width: 64rem) and (min-aspect-ratio: 1001/1000)";
/** Smallest size of the word Menu, in CSS pixels */
const MENU_SIZE = 24;
/** Height of the page's header, in CSS pixels. It lies over the top of the hawk's scene. */
const HEADER = 96;
/** Sharper than this costs more time than it shows. */
const MAX_PIXELS = 4_500_000;

/** With reduced motion, scrolling turns between still pictures: the hero, the hawk on its way, and the stats. */
const stills = [
  { until: 0.2, at: 0 },
  { until: 0.5, at: 0.38 },
  { until: Infinity, at: 0.9 },
];

const dropletNames: DropletName[] = ["countdown", "applyBy", "apply"];

/** A link's box on the scene: middle and size in percent, and its tilt. */
export type Box = { name: string; left: number; top: number; width: number; height: number; angle: number };

/** One frame of the scroll scene, in CSS pixels */
export type Frame = Placed & {
  /** How far through the scene the page has scrolled, 0 to 1 */
  part: number;
};

/** `held` stops what moves by itself, and `calm` is for visitors who ask for less motion. */
export type Stillness = { held: boolean; calm: boolean };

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
  /** Where the scene is. It eases after the scroll. */
  private part: number | null = null;
  private time = 0;
  private opening: number | null;
  private onScreen = true;
  private text: DropletText;
  private stillness: Stillness = { held: false, calm: false };

  constructor(private readonly options: Options) {
    const { canvas, open, text, onError } = options;
    this.context = canvas.getContext("2d")!;
    this.opening = open ? 0 : null;
    this.text = text;

    const resizes = new ResizeObserver(() => {
      this.layOut().catch(onError);
    });
    resizes.observe(canvas);
    const views = new IntersectionObserver((entries) => {
      this.onScreen = entries[entries.length - 1].isIntersecting;
      if (this.onScreen) this.wake();
      else this.finish();
    });
    views.observe(canvas);
    const { signal } = this.cleanup;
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

  setStill(stillness: Stillness) {
    this.stillness = stillness;
    if (this.still) this.finish();
    this.wake();
  }

  private get still() {
    return this.stillness.held || this.stillness.calm;
  }

  /** Jumps to the full rivers. */
  finish = () => {
    if (this.opening === null) return;
    this.opening = null;
    this.options.onOpened();
    this.wake();
  };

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
    this.flyover = new Flyover(this.scene, scenery, this.reach, HEADER / this.unit);
    onLayout(this.boxes(this.scene));
    // Resizing cleared the canvas, so draw before the browser shows it.
    this.follow(0);
    this.draw(0);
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

  /** Moves the scene toward where the page has scrolled. Returns whether it's still on its way. */
  private follow(seconds: number) {
    const { track, canvas } = this.options;
    const length = track.offsetHeight - canvas.clientHeight;
    const scrolled = length > 0 ? clamp01(-track.getBoundingClientRect().top / length) : 0;
    if (this.stillness.calm) {
      this.part = stills.find(({ until }) => scrolled < until)!.at;
    } else if (this.part === null || this.still || Math.abs(scrolled - this.part) < 0.0002) {
      this.part = scrolled;
    } else {
      this.part += (scrolled - this.part) * (1 - Math.exp(-seconds * 9));
    }
    return this.part !== scrolled && !this.stillness.calm;
  }

  private step(ms: number) {
    const { states } = this.options;
    if (!this.still) this.time += ms / 1000;
    if (this.opening !== null) {
      this.opening += ms / 1000;
      if (this.opening >= openingTimes.end) this.finish();
    }
    const moving = states.step(ms, this.still);
    const following = this.follow(ms / 1000);
    this.draw(ms / 1000);
    if (!this.onScreen) return "none";
    const flying = !this.still && this.part! > 0 && this.flyover?.busy;
    if (this.opening !== null || moving || following || flying) return "every";
    return this.still ? "none" : "some";
  }

  private draw(seconds: number) {
    const { scene, scenery, flyover, context, scale, unit } = this;
    if (!scene || !scenery || !flyover) return;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    if (this.opening === null) {
      const part = this.part ?? 0;
      const { cards, signLift } = flyover.draw(context, part, {
        time: this.time,
        seconds: this.still ? 0 : seconds,
        text: this.text,
        linkState: this.options.states.get,
      });
      this.options.onFrame({
        part,
        signLift: signLift * unit,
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
