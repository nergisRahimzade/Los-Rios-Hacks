import { Dice, mixed } from "@/lib/falcon/ink";
import { water } from "@/lib/river/colors";
import { drawBead, drawDroplet, drawHanging, drawSplash, droplets, type DropletName } from "@/lib/river/droplets";
import { drawRiver, type River } from "@/lib/river/river";
import type { LayerName, Moment, Reach, Scene, Scenery } from "@/lib/river/scene";
import { clamp01, easeOut, fill, fillEllipse, type Canvas, type Point } from "@/lib/river/shapes";
import { tallLayout } from "@/lib/river/tall-layout";
import { gliding } from "./gliding";
import { leaving, START, through } from "./route";

/** A place in the hero, and how it is turned and scaled on the screen */
type View = { focus: Point; zoom: number; turn: number; lift: number };
/** The matrix of a CSS transform, in the hero's units */
export type Matrix = [a: number, b: number, c: number, d: number, e: number, f: number];

/** Space around a droplet's own picture, for its rim and its shadow */
const MARGIN = 70;
/** All of the menu's words float above this line. */
const MENU_FLOOR = 440;
const dice = new Dice(12);
/** Small drops that fly off with a droplet */
const spatter = Array.from({ length: 16 }, () => ({ aside: dice.roll(), fast: dice.roll(), up: dice.roll(), size: dice.roll() }));
const names: DropletName[] = ["applyBy", "countdown", "apply"];

/**
 * The hero is a moment that stands still: its droplets hang in the air. The first scroll lets time go on. The hawk
 * comes down the river and frees every droplet it passes, and the camera swings after it until the river fills the view.
 */
export class Departure {
  private readonly way: (typeof leaving)["wide" | "tall"];
  private readonly stretch: number;
  /** Pictures of the droplets and the menu, which are too much work to draw again and again while the camera moves */
  private readonly pictures = new Map<DropletName | "menu", HTMLCanvasElement>();
  private ready = false;

  constructor(
    private readonly scene: Scene,
    private readonly scenery: Scenery,
    private readonly reach: Reach,
    private readonly rivers: { upper: River; lower: River; pond: River },
  ) {
    this.way = scene.layout === tallLayout ? leaving.tall : leaving.wide;
    this.stretch = scene.width / scene.layout.width;
  }

  /** Where the hawk is in the hero */
  private spot(at: number): Point {
    return [this.way.x(at) * this.stretch, this.way.y(at)];
  }

  private view(at: number): View {
    const { way } = this;
    const [halfWidth, halfHeight] = [this.scene.width / 2, this.reach.height / 2];
    const [zoom, turn, follow] = [way.zoom(at), way.turn(at), way.follow(at)];
    const [x, y] = this.spot(at);
    // The picture ends at the top and at both sides. The ground goes on below it.
    const [cos, sin] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
    const across = (halfWidth * cos + halfHeight * sin) / zoom;
    const down = (halfWidth * sin + halfHeight * cos) / zoom;
    const side = Math.min(across, halfWidth);
    return {
      focus: [
        Math.max(side, Math.min(this.scene.width - side, mixed(halfWidth, x, follow))),
        Math.max(down, mixed(halfHeight, y, follow)),
      ],
      zoom,
      turn,
      lift: way.lift(at),
    };
  }

  /** Things closer to the camera than the river move past it faster: `near` is 1 for the river itself. */
  private matrix({ focus: [x, y], zoom, turn, lift }: View, near: number): Matrix {
    const scale = zoom ** near;
    const [cos, sin] = [Math.cos(turn) * scale, Math.sin(turn) * scale];
    const [dx, dy] = [-x, -y - (near > 1 ? lift : 0)];
    return [cos, sin, -sin, cos, this.scene.width / 2 + cos * dx - sin * dy, this.reach.height / 2 + sin * dx + cos * dy];
  }

  /** Where the hero's title goes. The camera leaves it behind. */
  title(at: number) {
    return this.matrix(this.view(at), 1.25);
  }

  /** Where the hawk is on the screen, and how large */
  hawk(at: number) {
    const [a, b, c, d, e, f] = this.matrix(this.view(at), 1);
    const [x, y] = this.spot(at);
    return { x: a * x + c * y + e, y: b * x + d * y + f, size: this.way.size(at) };
  }

  pose = (at: number) => gliding(this.way, at);

  /** The hero without the hawk */
  draw(c: Canvas, at: number, moment: Omit<Moment, "opening">) {
    const { layout, width } = this.scene;
    const { height, floor } = this.reach;
    const since = at - START;
    const view = this.view(at);
    if (since <= 0) this.ready = false;
    else if (!this.ready) this.takePictures(c, moment);
    // The water picks up speed.
    const time = moment.time + 5 * since ** 2;
    const layer = (name: LayerName, down = 0) => {
      const { x, y, width: w, height: h } = layout.layers[name];
      c.drawImage(this.scenery[name], x * this.stretch, y + down, w * this.stretch, h);
    };

    c.fillStyle = "#48708a";
    c.fillRect(0, 0, width, height);
    c.save();
    c.transform(...this.matrix(view, 1));
    layer("land");
    drawRiver(c, this.rivers.upper, layout.upper.look, time);
    layer("shore");
    drawRiver(c, this.rivers.lower, layout.lower.look, time);
    if (since <= 0) this.drawMenu(c, moment);
    else if (at < this.way.wordsGone) c.drawImage(this.pictures.get("menu")!, 0, 3 * Math.sin(since * 5), width, MENU_FLOOR);
    this.drawTrail(c, at);
    layer("bank");
    drawRiver(c, this.rivers.pond, layout.pond.look, time);
    layer("near");
    layer("pondLife");
    this.scene.drawGround(c, this.reach);
    c.restore();

    c.save();
    c.transform(...this.matrix(view, 1.5));
    layer("leaves", floor - layout.height);
    c.restore();
    c.save();
    c.transform(...this.matrix({ ...view, lift: 0 }, 1.1));
    this.drawDroplets(c, at, moment);
    c.restore();
  }

  private drawMenu(c: Canvas, { time, linkState }: Omit<Moment, "opening">) {
    for (const word of this.scene.words) {
      const state = linkState(word.text);
      word.float(time, easeOut(state.rest));
      word.draw(c, state);
    }
  }

  /** The hawk's shadow on the river, and the water it stirs up behind it */
  private drawTrail(c: Canvas, at: number) {
    const since = at - START;
    const shown = 1 - through(-0.5, -0.28, at);
    if (since <= 0 || !shown) return;
    const { way } = this;
    c.save();
    c.globalAlpha = shown;
    const real = (when: number) => way.size(when) / way.zoom(when);
    for (const side of [-1, 1]) {
      const [near, far]: Point[][] = [[], []];
      for (let i = 0; i <= 14; i++) {
        const when = at - i * 0.028;
        if (when < START) break;
        const [x, y] = this.spot(when);
        const [px, py] = this.spot(when - 0.02);
        const [nx, ny] = this.spot(when + 0.02);
        const length = Math.hypot(nx - px, ny - py) || 1;
        const [ux, uy] = [(nx - px) / length, (ny - py) / length];
        const size = real(when);
        const apart = side * size * (90 + 34 * i);
        const half = size * 26 * Math.sin((Math.PI * (i + 1)) / 16);
        const middle = y + 150 * size;
        near.push([x - uy * (apart - half), middle + ux * (apart - half) * 0.6]);
        far.push([x - uy * (apart + half), middle + ux * (apart + half) * 0.6]);
      }
      if (near.length > 2) fill(c, [...near, ...far.reverse()], water.foam);
    }
    const [x, y] = this.spot(at);
    const size = real(at);
    fillEllipse(c, x, y + 260 * size, 560 * size, 70 * size, "rgba(34, 38, 92, 0.3)");
    c.restore();
  }

  private place(c: Canvas, name: DropletName) {
    const { x, y, scale } = this.scene.layout.droplets[name];
    const { splash } = droplets[name];
    c.translate(x * this.stretch, y);
    c.scale(scale, scale);
    c.translate(-splash[0], -splash[1]);
  }

  private drawDroplets(c: Canvas, at: number, { time, text, linkState }: Omit<Moment, "opening">) {
    const flying = at > START;
    for (const name of names) {
      c.save();
      this.place(c, name);
      if (flying) this.drawFreed(c, name, at, time);
      else drawHanging(c, droplets[name], text, linkState(name), time);
      c.restore();
    }
  }

  private box(name: DropletName) {
    const xs = droplets[name].outline.map((point) => point[0]);
    const ys = droplets[name].outline.map((point) => point[1]);
    const [x, y] = [Math.min(...xs) - MARGIN, Math.min(...ys) - MARGIN];
    return { x, y, width: Math.max(...xs) + MARGIN - x, height: Math.max(...ys) + MARGIN - y };
  }

  private takePictures(c: Canvas, moment: Omit<Moment, "opening">) {
    const { text, linkState } = moment;
    const { width: sceneWidth } = this.scene;
    const pixels = c.canvas.width / sceneWidth;
    const menu = this.pictures.get("menu") ?? document.createElement("canvas");
    this.pictures.set("menu", menu);
    [menu.width, menu.height] = [c.canvas.width, Math.ceil(MENU_FLOOR * pixels)];
    const onMenu = menu.getContext("2d")!;
    onMenu.scale(pixels, pixels);
    this.drawMenu(onMenu, moment);
    for (const name of names) {
      const { x, y, width, height } = this.box(name);
      const picture = this.pictures.get(name) ?? document.createElement("canvas");
      this.pictures.set(name, picture);
      const scale = pixels * this.scene.layout.droplets[name].scale;
      [picture.width, picture.height] = [Math.ceil(width * scale), Math.ceil(height * scale)];
      const own = picture.getContext("2d")!;
      own.scale(scale, scale);
      own.translate(-x, -y);
      drawDroplet(own, droplets[name], text, linkState(name));
    }
    this.ready = true;
  }

  /** A droplet goes on with its leap once the hawk has passed: past the viewer and out of the picture. */
  private drawFreed(c: Canvas, name: DropletName, at: number, time: number) {
    const droplet = droplets[name];
    const { splash, middle, outline, beads, crown } = droplet;
    const { x, y, width, height } = this.box(name);
    const free = Math.max(0, at - this.way.freed[name]);
    // Time starts slowly, so each one stirs before it is free.
    const stir = through(START, START + 0.5, at);
    const far = Math.hypot(middle[0] - splash[0], middle[1] - splash[1]);
    const [ux, uy] = [(middle[0] - splash[0]) / far, (middle[1] - splash[1]) / far];
    const [tipX, tipY] = outline[0];

    const fallen = clamp01(free / 0.32);
    if (fallen < 1) drawSplash(c, droplet, crown * (1 + 0.12 * stir + 0.9 * Math.sin(Math.PI * fallen) * (1 - fallen)) * (1 - fallen ** 2));
    beads.forEach((bead, i) => {
      const speed = 260 + 90 * i;
      const [bx, by] = [bead.x + ux * speed * free, bead.y - 14 * stir - (330 - 60 * i) * free + 1500 * free ** 2];
      if (free < 0.6) drawBead(c, { ...bead, x: bx, y: by });
    });
    // Water that the leap leaves behind
    if (free > 0 && free < 0.5) {
      for (const { aside, fast, up, size } of spatter) {
        const spread = (aside - 0.5) * 1.9;
        const speed = 220 + 1150 * fast;
        const [dx, dy] = [ux * Math.cos(spread) - uy * Math.sin(spread), ux * Math.sin(spread) + uy * Math.cos(spread)];
        const radius = (3 + 13 * size ** 2) * (1 - free / 0.5);
        fillEllipse(c, splash[0] + dx * speed * free, splash[1] + dy * speed * free - 420 * up * free + 1100 * free ** 2, radius, radius, water.spray);
      }
    }

    const gone = 380 * free + 4600 * free ** 2;
    if (gone > 3600) return;
    const grown = 1 + 0.03 * stir + 0.8 * free + 3 * free ** 2;
    c.save();
    c.translate(tipX + ux * gone, tipY + uy * gone);
    c.rotate(0.03 * stir * Math.sin(time * 9 + splash[0]) * (1 - fallen) + 0.5 * free * Math.sign(ux * uy || 1));
    // It stretches along its way.
    const along = Math.atan2(uy, ux);
    const pull = 1 + 0.35 * Math.sin(Math.PI * clamp01(free / 0.3));
    c.rotate(along);
    c.scale(grown * pull, grown / Math.sqrt(pull));
    c.rotate(-along);
    c.translate(-tipX, -tipY);
    c.drawImage(this.pictures.get(name)!, x, y, width, height);
    c.restore();
  }
}
