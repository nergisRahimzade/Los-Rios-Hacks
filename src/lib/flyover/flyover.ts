import { eased, mixed } from "@/lib/falcon/ink";
import { drawHawk, featherTips, onWing, type HawkPose } from "@/lib/hawk/hawk";
import { drawRiver, River, type Ribbon, type RiverLook } from "@/lib/river/river";
import type { LayerName, Moment, Reach, Scene, Scenery } from "@/lib/river/scene";
import { clamp01, type Canvas, type Point } from "@/lib/river/shapes";
import { tallLayout } from "@/lib/river/tall-layout";
import { Departure, type Matrix } from "./departure";
import { gliding } from "./gliding";
import { drawBlur, drawRush, LowRiver, sway, type Reach as WingReach } from "./low-river";
import { back, BURST, FOUND, GONE, HIT, low, shiver, START, through, WHIP } from "./route";
import { drawShards } from "./shards";
import { tallPlan, unfold, Vista, widePlan } from "./vista";

/**
 * A stat's spot on the near wing, in the pixels of the sketch. On phones the wing is too small to read
 * from, so each stat slides out from there to a place of its own: a part of the width, and units down.
 */
export type CardSpot = { on: Point; tilt: number; out?: Point };

const arrangements = {
  wide: {
    plan: widePlan,
    way: back.wide,
    /** Units in a pixel of the flight over the water, which is laid out for a window of 1280 by 720 */
    unit: 1.5,
    cards: [
      { on: [752, 532], tilt: -4 },
      { on: [990, 350], tilt: 3 },
      { on: [1388, 430], tilt: -4 },
      { on: [1138, 572], tilt: 4 },
    ] as CardSpot[],
  },
  tall: {
    plan: tallPlan,
    way: back.tall,
    unit: 1,
    cards: [
      { on: [760, 560], tilt: -4, out: [0.27, 1020] },
      { on: [1000, 372], tilt: 4, out: [0.725, 975] },
      { on: [1160, 610], tilt: 3, out: [0.265, 1303] },
      { on: [1370, 420], tilt: -4, out: [0.73, 1260] },
    ] as CardSpot[],
  },
};

/** The hero's river turns into the wide one between these moments. By then, both run down the screen. */
const DIVE = [-0.16, 0.1] as const;

/** The hero's ribbons end where its picture does. From up high, more of them carry the current on. */
function longer({ ribbons, ...look }: RiverLook): RiverLook {
  const [deep, pale, slim] = ribbons;
  const next = (ribbon: Ribbon, from: number, to: number, across: number, half: number, phase: number): Ribbon => ({
    ...ribbon,
    from,
    to,
    across: [[from, across], [(from + to) / 2, across + 0.06 * Math.sin(phase * 3)], [to, across]],
    half: [[from, half * 0.6], [(from + to) / 2, half], [to, half * 0.6]],
    swell: 4,
    point: 4,
    phase,
    line: undefined,
  });
  const far = typeof pale.across === "number" && pale.across > 0.5 ? 0.97 : 0.03;
  const more = Array.from({ length: 8 }, (_, i) => {
    const from = 11 + i * 12;
    return [
      next(deep, from, from + 16, 0.5 + 0.04 * (i % 2), 0.22, 3 + i),
      next(pale, from + 2, from + 14, i % 2 ? far : 1 - far, 0.13, 5 + i),
    ];
  });
  return {
    ...look,
    ribbons: [{ ...deep, to: 15, point: 4 }, { ...pale, to: 14, point: 3 }, ...more.flat(), slim],
  };
}

/** What the page needs to place its own text over the picture. */
export type Placed = {
  cards: { x: number; y: number; tilt: number; size: number; open: number }[];
  /** Where the hero's title goes, or null once it is gone */
  title: Matrix | null;
};

/** `calm` is how far the hawk has come to rest in its last pose, 0 to 1. */
type FlyoverMoment = Omit<Moment, "opening"> & { calm: number };

/** The head leads each turn, and the tail follows late. */
function leaning(roll: (at: number) => number, at: number) {
  const now = roll(at);
  return { roll: now, lead: roll(at + 0.09) - now, lag: roll(at - 0.09) - now };
}

/** The scene that carries on from the hero: the hawk grazes the river, bursts away, and comes back with the stats. */
export class Flyover {
  private readonly tall: boolean;
  private readonly set: (typeof arrangements)["wide" | "tall"];
  private readonly vista: Vista;
  private readonly rivers: Record<"upper" | "lower", { hero: River; high: River; look: RiverLook }>;
  private readonly water: LowRiver;
  /** Half the window over the water, in pixels of that part of the flight */
  private readonly half: { width: number; height: number };
  /** A copy of the hero, to fade out over the water */
  private readonly copy = document.createElement("canvas");
  private readonly departure: Departure;

  constructor(
    private readonly scene: Scene,
    private readonly scenery: Scenery,
    private readonly reach: Reach,
    /** How much of the top the page's header covers */
    private readonly header: number,
    c: Canvas,
  ) {
    const { layout, width } = scene;
    const stretch = width / layout.width;
    this.tall = layout === tallLayout;
    this.set = arrangements[this.tall ? "tall" : "wide"];
    const { plan, unit } = this.set;
    this.vista = new Vista(plan, stretch, reach.height);
    const stretched = (banks: number[][]) => new River(banks.map(([ax, ay, bx, by]) => [ax * stretch, ay, bx * stretch, by]));
    const river = (name: "upper" | "lower", side: 1 | -1) => ({
      hero: stretched(layout[name].banks),
      high: stretched(unfold(layout[name].banks, plan[name], plan.shown[name], side)),
      look: longer(layout[name].look),
    });
    this.rivers = { upper: river("upper", -1), lower: river("lower", 1) };
    this.half = { width: width / 2 / unit, height: reach.height / 2 / unit };
    this.water = new LowRiver(this.half, (at) => this.wingReach(c, at));
    this.departure = new Departure(scene, scenery, reach, {
      upper: this.rivers.upper.hero,
      lower: this.rivers.lower.hero,
      pond: stretched(layout.pond.banks),
    });
    // The first picture of each kind takes the browser a moment, so it draws them once before the flight.
    const { copy } = this;
    [copy.width, copy.height] = [c.canvas.width, c.canvas.height];
    const own = copy.getContext("2d")!;
    own.scale(copy.width / width, copy.width / width);
    for (const { x, y, width: w, height: h, name } of Object.entries(layout.layers).map(([name, layer]) => ({ ...layer, name }))) {
      own.drawImage(scenery[name as LayerName], x * stretch, y, w * stretch * 1.1, h * 1.1);
    }
    this.drawWater(own, 0.1, true);
    this.drawWater(own, BURST + 0.1, true);
  }

  /** Draws the moment `at` seconds into the flight, and says where the stats go on top. */
  draw(c: Canvas, at: number, moment: FlyoverMoment): Placed {
    const covered = clamp01((at - DIVE[0]) / (DIVE[1] - DIVE[0]));
    if (covered < 1) this.departure.draw(c, at, moment);
    if (covered > 0 && covered < 1) this.keepCopy(c);
    if (covered > 0 && at < FOUND) this.drawWater(c, at, covered === 1);
    if (covered > 0 && covered < 1) this.drawCopy(c, 1 - covered);
    if (at > START && covered < 1) this.drawDeparting(c, at);
    const cards = at < FOUND ? this.hiddenCards() : this.drawReturn(c, at, moment);

    const turned = at < FOUND ? through(WHIP + 0.05, WHIP + 0.15, at) : 1 - through(FOUND, FOUND + 0.12, at);
    drawBlur(c, this.scene.width, this.reach.height, at, turned);
    return { cards, title: covered < 1 ? this.departure.title(at) : null };
  }

  private keepCopy(c: Canvas) {
    const own = this.copy.getContext("2d")!;
    own.setTransform(1, 0, 0, 1, 0, 0);
    own.drawImage(c.canvas, 0, 0);
  }

  private drawCopy(c: Canvas, shown: number) {
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = shown;
    c.drawImage(this.copy, 0, 0);
    c.restore();
  }

  /** The hawk on its way out of the hero, on top of both pictures, so it never leaves the view */
  private drawDeparting(c: Canvas, at: number) {
    const { x, y, size } = this.departure.hawk(at);
    const next = this.lowSpot(at);
    const { unit } = this.set;
    const { closer } = sway(at);
    const over = through(-0.42, 0.04, at);
    const middle = [this.scene.width / 2, this.reach.height / 2];
    c.save();
    c.translate(mixed(x, middle[0] + next.x * unit * closer, over), mixed(y, middle[1] + next.y * unit * closer, over));
    const scale = mixed(size, next.size * unit * closer, over);
    c.scale(scale, scale);
    drawHawk(c, at < 0 ? this.departure.pose(at) : gliding(low, at));
    c.restore();
  }

  /** Where the hawk is over the water, from the middle of the window. The burst always reaches past the corner. */
  private lowSpot(at: number) {
    const out = eased(BURST, GONE, at);
    const [wide, high] = [Math.max(1, this.half.width / 640), Math.max(1, this.half.height / 360)];
    return {
      x: (low.x(at) - 0.5) * 1280 * mixed(1, wide, out),
      y: (low.y(at) - 0.5) * 720 * mixed(1, high, out),
      size: low.size(at),
    };
  }

  private wingReach(c: Canvas, at: number): WingReach {
    const { x, y, size } = this.lowSpot(at);
    const tips = featherTips(c, gliding(low, at));
    const lowest = tips.reduce((a, b) => (b[1] > a[1] ? b : a));
    const across = tips.map((tip) => tip[0]);
    return {
      x: x + lowest[0] * size,
      y: y + lowest[1] * size,
      left: x + Math.min(...across) * size,
      right: x + Math.max(...across) * size,
    };
  }

  private drawWater(c: Canvas, at: number, withHawk: boolean) {
    const { half, water } = this;
    const { unit } = this.set;
    const { x, y, roll, closer } = sway(at);
    // The camera pulls back a little before it whips around after the hawk.
    const lag = -26 * Math.sin(Math.PI * clamp01((at - WHIP + 0.06) / 0.09));
    const pan = (lag + 2100 * through(WHIP, FOUND + 0.08, at) ** 1.6) * (half.width / 640);
    c.save();
    c.scale(unit, unit);
    c.translate(half.width - pan + x, half.height + y - 0.1 * pan);
    c.rotate(roll);
    c.scale(closer, closer);
    const lean = Math.abs(roll) * Math.max(half.width, half.height) + 60;
    water.draw(c, at, { left: lean + Math.max(0, -pan), right: lean + Math.max(0, pan), high: lean + 0.1 * Math.abs(pan) });
    if (withHawk && at < GONE) {
      const { x: hx, y: hy, size } = this.lowSpot(at);
      const rush = this.lowSpot(Math.min(at, BURST + 0.13));
      drawRush(c, rush.x, rush.y, at, 2 * Math.hypot(half.width, half.height));
      // It crouches before the burst, and stretches out in it.
      const stretch = 1 - 0.12 * eased(1.8, 2, at) * (1 - eased(2.02, 2.05, at)) + 0.28 * eased(2.04, 2.1, at);
      const along = at < BURST ? Math.PI / 2 : 0.75;
      c.save();
      c.translate(hx, hy);
      c.rotate(along);
      c.scale(stretch, 1 / Math.sqrt(stretch));
      c.rotate(-along);
      c.scale(size, size);
      drawHawk(c, gliding(low, at));
      c.restore();
    }
    water.drawSpray(c, at);
    c.restore();
  }

  /** The hawk comes back over the valley and spreads its wing, and the stats burst out. */
  private drawReturn(c: Canvas, at: number, { time, calm }: FlyoverMoment): Placed["cards"] {
    const { way } = this.set;
    const { floor, height } = this.reach;
    const { layout, width } = this.scene;
    const passed = at - FOUND;
    const shake: Point = [shiver(at, HIT, 24, 58, 9), shiver(at, HIT, -30, 50, 9)];

    // The camera comes to rest together with the hawk. Until then it is close enough that no edge ever shows.
    const coming = 1 - through(FOUND, HIT, at);
    const roll = 0.11 * back.roll(at - 0.09) + shiver(at, FOUND, 0.04, 11, 6);
    const across = Math.max(width / height, height / width);
    const closer = (Math.cos(roll) + across * Math.abs(Math.sin(roll))) * (1 + 0.1 * coming);
    const slide = width * (0.18 * Math.exp(-passed * 14) * Math.cos(passed * 9) - 0.02 * coming);
    c.save();
    c.fillStyle = "#48708a";
    c.fillRect(0, 0, width, height);
    c.translate(width / 2 + shake[0] + slide, height / 2 + shake[1] + 20 * coming);
    c.rotate(roll);
    c.scale(closer, closer);
    c.translate(-width / 2, -height / 2);
    this.vista.drawLand(c);
    drawRiver(c, this.rivers.upper.high, this.rivers.upper.look, time);
    drawRiver(c, this.rivers.lower.high, this.rivers.lower.look, time);
    this.vista.drawTrees(c);
    this.vista.drawClouds(c, time);
    c.restore();

    // At rest it glides: a slow rise and fall that never stops.
    const breath = (late: number) => Math.sin(time * 1.4 - late) * calm;
    // On short windows the header takes a large part of the sky, so the hawk settles lower.
    const under = Math.max(0, this.header - 215) * (1 - coming);
    // Narrow windows get a smaller hawk, so all of it fits.
    const fit = Math.min(1, width / layout.width);
    const spot = (when: number) => ({
      x: way.x(when) * width + shiver(when, HIT, -15, 14, 6),
      y: way.y(when) * (this.tall ? floor : layout.height) + under,
      size: way.size(when) * fit,
    });
    const { x, y: middle, size } = spot(at);
    const y = middle + 9 * breath(0) * size;
    const open = through(HIT - 0.17, HIT, at);
    const pose = this.backPose(at, time, open, breath);

    this.drawWind(c, at, spot);
    const hit = at - HIT;
    const burst = hit < 0 ? 0 : 1 - Math.exp(-hit * 9);
    // The shapes shoot out a little too far, and spring back.
    const spring = 1 + shiver(at, HIT, 0.2, 16, 7);
    c.save();
    c.translate(x + shake[0], y + shake[1]);
    c.scale(size, size);
    const shapes = (layer: "back" | "front") => {
      if (hit <= 0) return;
      c.save();
      c.scale(spring, spring);
      drawShards(c, layer, burst, time);
      c.restore();
    };
    shapes("back");
    drawHawk(c, pose);
    shapes("front");
    c.restore();

    // The stats hold still while the hawk breathes, so they are easy to read.
    const level = { yaw: 0, pitch: 0, roll: 0 };
    const end = HIT + 1;
    const resting: HawkPose = {
      ...pose,
      sway: 0,
      open: 1,
      body: { yaw: back.yaw(end), pitch: back.pitch(end), roll: back.roll(end) },
      neck: level,
      rear: level,
    };
    return this.set.cards.map(({ on, tilt, out }, i) => {
      const since = hit - 0.02 - i * 0.045;
      if (since <= 0) return { x, y, tilt, size: 0.3, open: 0 };
      // Each one pops past its size, and settles.
      const pop = 1 - Math.exp(-since * 14) * Math.cos(since * 22);
      const turn = tilt + 14 * Math.exp(-since * 9) * Math.sin(since * 20) * (i % 2 ? 1 : -1);
      const [dx, dy] = onWing(c, on, resting);
      const [ux, uy] = [x + shake[0] + dx * size, y + shake[1] + dy * size];
      const shown = Math.min(1, since * 12);
      if (!out) return { x: ux, y: uy, tilt: turn, size: pop, open: shown };
      return {
        x: mixed(ux, out[0] * width, pop),
        y: mixed(uy, out[1], pop) + 5 * Math.sin(time * 1.1 + i * 1.9) * calm,
        tilt: turn,
        size: 0.3 + 0.7 * pop,
        open: shown,
      };
    });
  }

  private backPose(at: number, time: number, open: number, breath: (late: number) => number): HawkPose {
    const { roll, lead, lag } = leaning(back.roll, at);
    const [yaw, pitch] = [back.yaw(at), back.pitch(at)];
    return {
      phase: back.phase(at),
      power: back.power(at) * (1 - open),
      open,
      sway: open * shiver(at, HIT, 0.09, 17, 5) + 0.05 * breath(0),
      time,
      wind: mixed(1, 0.4, open),
      body: { yaw, pitch: pitch + 0.012 * breath(0.4), roll },
      // In the end it looks at the visitor.
      neck: {
        yaw: 0.3 * through(FOUND + 0.5, HIT, at) - 0.3 * lead,
        pitch: -0.55 * pitch + shiver(at, HIT - 0.08, 0.12, 15, 6) - 0.02 * breath(0.9),
        roll: -0.4 * roll + 0.3 * lead,
      },
      rear: {
        yaw: 0.1 * roll + 0.3 * lag,
        pitch: 0.15 + shiver(at, HIT - 0.05, -0.14, 14, 5) + 0.03 * breath(1.2),
        roll: 0.2 * roll + 0.5 * lag,
      },
      // It fans its tail out to slow down.
      fan: 0.95 + 0.35 * Math.sin(Math.PI * open) + 0.05 * open,
      legs: 0.25 + 0.6 * Math.sin(Math.PI * open),
    };
  }

  /** Air torn along the path behind the hawk while it is fast */
  private drawWind(c: Canvas, at: number, spot: (when: number) => { x: number; y: number; size: number }) {
    const strength = through(FOUND + 0.36, FOUND + 0.56, at) * (1 - through(HIT - 0.14, HIT, at));
    if (!strength) return;
    c.beginPath();
    for (let i = -2; i <= 2; i++) {
      const [upper, lower]: Point[][] = [[], []];
      for (let n = 0; n <= 10; n++) {
        const { x, y, size } = spot(Math.max(FOUND, at - 0.07 - n * (0.024 + 0.008 * ((i * i) % 3))));
        const half = (1 - n / 10) * (2 + 9 * size) * strength;
        const across = y + i * 125 * size;
        upper.push([x + 60 * size, across - half]);
        lower.push([x + 60 * size, across + half]);
      }
      [...upper, ...lower.reverse()].forEach(([px, py], n) => (n ? c.lineTo(px, py) : c.moveTo(px, py)));
      c.closePath();
    }
    c.fillStyle = "rgba(255, 246, 230, 0.8)";
    c.fill();
  }

  /** Out of sight, but at full size, so the browser can get them ready */
  private hiddenCards(): Placed["cards"] {
    const { width } = this.scene;
    return this.set.cards.map(({ tilt }) => ({ x: width / 2, y: this.reach.height / 2, tilt, size: 1, open: 0 }));
  }
}
