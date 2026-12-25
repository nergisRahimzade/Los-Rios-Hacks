import type { DropletName, DropletText } from "./droplets";
import { loadDisplayFont } from "./lettering";
import type { LinkStates } from "./link-states";
import { Loop } from "./loop";
import { openingTimes } from "./opening";
import { Scene, type LayerName, type SceneLayout, type Scenery } from "./scene";
import { tallLayout } from "./tall-layout";
import { wideLayout } from "./wide-layout";

/** These match the `tall` and `long-river` variants in globals.css. */
const TALL = "(max-width: 639px), (max-aspect-ratio: 1/1)";
const LONG_RIVER = "(min-width: 64rem) and (min-aspect-ratio: 1001/1000)";
/** Smallest size of the word Menu, in CSS pixels */
const MENU_SIZE = 24;
/** Sharper than this costs more time than it shows. */
const MAX_PIXELS = 5_500_000;

const dropletNames: DropletName[] = ["countdown", "applyBy", "apply"];

/** A link's box on the scene: middle and size in percent, and its tilt. */
export type Box = { name: string; left: number; top: number; width: number; height: number; angle: number };

type Options = {
  canvas: HTMLCanvasElement;
  links: string[];
  states: LinkStates;
  text: DropletText;
  /** Whether the beds start dry and fill up */
  open: boolean;
  onLayout: (boxes: Box[]) => void;
  onOpened: () => void;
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

/** Runs the hero's canvas: the opening, the slow flow, and the links and droplets on it. */
export class HeroStage {
  private readonly context: CanvasRenderingContext2D;
  private readonly loop = new Loop((ms) => this.step(ms));
  private readonly cleanup = new AbortController();
  private scene: Scene | null = null;
  private scenery: Scenery | null = null;
  private scale = 1;
  private time = 0;
  private opening: number | null;
  private onScreen = true;
  private text: DropletText;
  private still = false;

  constructor(private readonly options: Options) {
    const { canvas, open, text, onError } = options;
    this.context = canvas.getContext("2d")!;
    this.opening = open ? 0 : null;
    this.text = text;

    const resizes = new ResizeObserver(() => {
      this.layOut().catch(onError);
    });
    resizes.observe(canvas);
    const views = new IntersectionObserver(([entry]) => {
      this.onScreen = entry.isIntersecting;
      if (this.onScreen) this.wake();
      else this.finish();
    });
    views.observe(canvas);
    this.cleanup.signal.addEventListener("abort", () => {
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
    if (still) this.finish();
    this.wake();
  }

  /** Jumps to the full rivers. */
  finish = () => {
    if (this.opening === null) return;
    this.opening = null;
    this.options.onOpened();
    this.wake();
  };

  private async layOut() {
    const { canvas, links, onLayout } = this.options;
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
    this.scale = canvas.height / layout.height;
    const shown = matchMedia(LONG_RIVER).matches ? links : ["Menu"];
    this.scene = new Scene(
      this.context,
      layout,
      canvas.width / (this.scale * layout.width),
      shown,
      (MENU_SIZE * layout.height) / clientHeight,
    );
    this.scenery = scenery;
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
      this.opening += ms / 1000;
      if (this.opening >= openingTimes.end) this.finish();
    }
    const moving = states.step(ms, this.still);
    this.draw();
    if (!this.onScreen) return "none";
    if (this.opening !== null || moving) return "every";
    return this.still ? "none" : "some";
  }

  private draw() {
    const { scene, scenery, context, scale } = this;
    if (!scene || !scenery) return;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    scene.draw(context, scenery, {
      time: this.time,
      opening: this.opening,
      text: this.text,
      linkState: this.options.states.get,
    });
  }
}
