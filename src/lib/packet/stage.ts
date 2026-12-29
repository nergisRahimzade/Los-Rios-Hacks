import { Loop } from "@/lib/river/loop";
import { END, openPages, turnBoard, Whirl, type Box, type PagePlace, type RestingPlace } from "./whirl";

/** Width of a page compared to its height */
const PAGE_SHAPE = 765 / 990;
/** How far along the fan each page lies, and how much it is turned */
const FAN = [
  { along: 0, down: 0, turn: -3 },
  { along: 0.37, down: 0, turn: 2 },
  { along: 0.7, down: 0.03, turn: 6 },
  { along: 1, down: 0.08, turn: 10 },
];
/** How fast the story goes, forward and back */
const FORWARD = 1.15;
const BACK = -1.3;

export type StageParts = {
  /** The place of the sign. Its parent is the scene, and the canvases stay inside that. */
  box: HTMLElement;
  sign: HTMLElement;
  /** Holds the pictures of the pages, the last page first, so that the first one is on top */
  pages: HTMLElement;
  behind: HTMLCanvasElement;
  ahead: HTMLCanvasElement;
};

/** Where the opened packet lies on the sign, and the flowers on its corners. Positions count from the sign's corner. */
function layOutPacket(w: number, h: number, flower: number) {
  const pageHeight = Math.min(h * 1.02, (w * 0.62) / PAGE_SHAPE);
  const page = { w: pageHeight * PAGE_SHAPE, h: pageHeight };
  const spread = Math.min(page.w * 0.9, w * 0.97 - page.w);
  const left = (w - page.w - spread) / 2;
  const top = (h - page.h) / 2 - 7;
  const places: PagePlace[] = FAN.map(({ along, down, turn }) => ({ x: along * spread, y: down * spread, turn }));

  const bottom = top + page.h;
  const at = (x: number, y: number, across: number, down: number, size: number): RestingPlace => ({
    x: x + across * flower,
    y: y + down * flower,
    size,
  });
  const firstEnd = left + page.w;
  const fanEnd = firstEnd + spread;
  const fanBottom = bottom + 0.08 * spread;
  const resting = [
    at(left, bottom, -0.1, -0.1, 1.4),
    at(left, bottom, 0.55, 0.35, 1.15),
    at(left, bottom, 1.2, 0.05, 0.93),
    at(firstEnd, bottom, -0.65, 0.25, 1.1),
    at(fanEnd, fanBottom, -0.8, -0.2, 1.28),
    at(fanEnd, fanBottom, -0.15, -0.65, 0.98),
    at(left, top, 0.05, 0.1, 1.03),
  ];
  // The rest only fits on a large board.
  if (w > 420)
    resting.push(
      at(left, bottom, -0.45, -0.75, 0.93),
      at(firstEnd, bottom, 0, -0.05, 0.87),
      at(fanEnd, fanBottom, -1.45, 0.05, 0.87),
      at(left, top, 0.6, -0.2, 0.8),
    );
  return { page, left, top, places, resting };
}

/** Plays the whirlwind that turns the sign into the packet, forward or back from wherever it is. */
export class PacketStage {
  private readonly pictures: HTMLElement[];
  private readonly loop: Loop;
  private readonly observer: ResizeObserver;
  private whirl?: Whirl;
  private places: PagePlace[] = [];
  private t = 0;
  private speed = 0;
  private now = 0;
  private open = false;
  private still = false;

  constructor(private readonly parts: StageParts) {
    this.pictures = ([...parts.pages.children] as HTMLElement[]).reverse();
    this.loop = new Loop(this.step);
    this.observer = new ResizeObserver(() => {
      // Most visitors never open it, so its flowers wait until then.
      this.whirl = undefined;
      if (this.t > 0) this.paint();
    });
    this.observer.observe(parts.box);
    this.observer.observe(parts.box.parentElement!);
  }

  show(open: boolean) {
    if (open === this.open) return;
    this.open = open;
    // Browsers put off hidden pictures. Without this, the first page would show up empty for a moment.
    if (open) for (const picture of this.parts.pages.querySelectorAll("img")) picture.decode().catch(() => {});
    if (this.still) this.jump();
    else this.loop.wake();
  }

  /** Without motion, one takes the other's place at once. */
  setStill(still: boolean) {
    this.still = still;
    if (still) this.jump();
  }

  destroy() {
    this.loop.stop();
    this.observer.disconnect();
    this.t = 0;
    if (this.whirl) this.paint();
  }

  private jump() {
    this.loop.stop();
    this.speed = 0;
    this.t = this.open ? END : 0;
    this.paint();
  }

  private step = (ms: number) => {
    const seconds = ms / 1000;
    this.now += seconds;
    // The speed changes gradually, so turning back halfway is soft as well.
    this.speed += ((this.open ? FORWARD : BACK) - this.speed) * (1 - Math.exp(-seconds / 0.16));
    this.t = Math.min(END, Math.max(0, this.t + this.speed * seconds));
    const ended = this.t === (this.open ? END : 0);
    if (ended) this.speed = 0;
    this.paint();
    if (!ended) return "every";
    return this.open ? "some" : "none";
  };

  private paint() {
    const { sign, pages, behind, ahead } = this.parts;
    this.whirl ??= this.layOut();
    const { packet, transform } = turnBoard(this.t);
    // Only out of sight, so that screen readers keep the heading
    sign.style.opacity = packet ? "0" : "";
    pages.style.visibility = packet ? "visible" : "";
    sign.style.transform = pages.style.transform = transform;
    openPages(this.t, this.places).forEach((place, i) => {
      this.pictures[i].style.transform = place;
    });

    const contexts = [behind, ahead].map((canvas) => {
      const c = canvas.getContext("2d")!;
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.restore();
      return c;
    });
    if (this.t > 0) this.whirl.draw(contexts[0], contexts[1], this.t, this.now);
  }

  /** Everything is measured in CSS pixels from the sign's corner. */
  private layOut() {
    const { box, pages, behind, ahead } = this.parts;
    const scene = box.parentElement!;
    const board: Box = { x: 0, y: 0, w: box.offsetWidth, h: box.offsetHeight };
    // 30 pixels on a phone and 40 on a laptop
    const size = 30 + (board.w - 330) * 0.055;
    const { page, left, top, places, resting } = layOutPacket(board.w, board.h, size);
    this.places = places;
    const fan = places[places.length - 1].x;
    Object.assign(pages.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${page.w}px`,
      height: `${page.h}px`,
      transformOrigin: `${(page.w + fan) / 2}px 50%`,
    });

    // The next thing below the sign is the form, or in a wide window the meadow, where the flowers have further to rise.
    const alone = getComputedStyle(scene).gridTemplateColumns.split(" ").length === 1;
    const sceneBottom = scene.clientHeight - box.offsetTop;
    const floor = Math.min(sceneBottom, board.h * (alone ? 1.6 : 2.18));

    const area = {
      left: Math.max(-box.offsetLeft, board.w * -0.8),
      top: Math.max(-box.offsetTop, board.h * -0.3 - board.w * 0.35),
      right: Math.min(scene.clientWidth - box.offsetLeft, board.w * 1.8),
      bottom: Math.min(sceneBottom, floor + size),
    };
    const sharpness = Math.min(2, devicePixelRatio);
    for (const canvas of [behind, ahead]) {
      const width = area.right - area.left;
      const height = area.bottom - area.top;
      Object.assign(canvas.style, {
        left: `${area.left}px`,
        top: `${area.top}px`,
        width: `${width}px`,
        height: `${height}px`,
      });
      canvas.width = Math.round(width * sharpness);
      canvas.height = Math.round(height * sharpness);
      const c = canvas.getContext("2d")!;
      c.setTransform(sharpness, 0, 0, sharpness, -area.left * sharpness, -area.top * sharpness);
    }
    return new Whirl({ board, floor, size, count: Math.round(66 + (board.w - 330) * 0.1), resting });
  }
}
