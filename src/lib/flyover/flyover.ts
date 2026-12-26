import { breast, drawHawk, type HawkPose } from "./bird";
import { drawHanging, droplets, type DropletName } from "@/lib/river/droplets";
import { drawRiver, River, type Ribbon, type RiverLook } from "@/lib/river/river";
import type { LayerName, Moment, Reach, Scene, Scenery } from "@/lib/river/scene";
import { clamp01, easeOut, smooth, type Canvas, type Point } from "@/lib/river/shapes";
import { tallLayout } from "@/lib/river/tall-layout";
import { drawShards } from "./shards";
import { tallPlan, unfold, Vista, widePlan } from "./vista";
import { mixed } from "./view";
import { flap, underWing, type WingPose } from "./wing";

/** The part of a stretch of scrolling that has passed, 0 to 1. */
const part = (p: number, from: number, to: number) => clamp01((p - from) / (to - from));

/**
 * Where the hawk is along its flight: the breast's x and y as parts of the stage, its size, and how far it
 * has turned from flying at the viewer, 0, to the side view, 1. The last four keys follow the four circles of the storyboard.
 */
type Key = [at: number, x: number, y: number, size: number, turn: number];

/** A smooth path through the keys, which are not evenly spaced. It comes to rest at the last one. */
function follow(keys: Key[], at: number) {
  const last = keys.length - 1;
  let i = 0;
  while (i < last - 1 && keys[i + 1][0] < at) i++;
  const [a, b] = [keys[i], keys[i + 1]];
  const span = b[0] - a[0];
  const t = clamp01((at - a[0]) / span);
  const read = (k: 1 | 2 | 3 | 4) => {
    const value = (key: Key) => (k === 3 ? Math.log(key[3]) : key[k]);
    const slope = (j: number) => {
      if (j === last) return 0;
      const [l, r] = [keys[Math.max(0, j - 1)], keys[j + 1]];
      return (value(r) - value(l)) / (r[0] - l[0]);
    };
    const [t2, t3] = [t * t, t * t * t];
    const result =
      (2 * t3 - 3 * t2 + 1) * value(a) +
      (t3 - 2 * t2 + t) * span * slope(i) +
      (3 * t2 - 2 * t3) * value(b) +
      (t3 - t2) * span * slope(i + 1);
    return k === 3 ? Math.exp(result) : result;
  };
  return { x: read(1), y: read(2), size: read(3), turn: clamp01(read(4)) };
}

/**
 * A stat's spot under the wing, in the pixels of the sketch. On phones the wing is too small to read
 * from, so each stat slides out from there to a place of its own: a part of the width, and units down.
 */
export type CardSpot = { under: Point; tilt: number; out?: Point };

/** In from the upper right, down through the middle, and up into the pose of the sketch on the left. */
const wideKeys: Key[] = [
  [0, 0.955, 0.4, 0.012, 0],
  [0.16, 0.9, 0.445, 0.05, 0.02],
  [0.42, 0.8, 0.55, 0.17, 0.22],
  [0.72, 0.56, 0.63, 0.52, 0.6],
  [1, 0.257, 0.53, 1.18, 1],
];
const tallKeys: Key[] = [
  [0, 0.955, 0.27, 0.02, 0],
  [0.16, 0.9, 0.3, 0.06, 0.02],
  [0.42, 0.79, 0.36, 0.15, 0.22],
  [0.72, 0.56, 0.4, 0.33, 0.6],
  [1, 0.255, 0.32, 0.605, 1],
];

/** Stretches of the scroll in which each thing happens */
const times = {
  leave: [0.02, 0.14],
  rise: [0.03, 0.27],
  fade: [0.11, 0.21],
  grow: [0.21, 0.27],
  /** The whole flight */
  fly: [0.1, 0.68],
} satisfies Record<string, Span>;
type Span = [number, number];

const arrangements = {
  wide: {
    plan: widePlan,
    keys: wideKeys,
    /** Height of the horizon in the hero */
    horizon: 200,
    cards: [
      { under: [340, 284], tilt: -4 },
      { under: [541, 162], tilt: 3 },
      { under: [778, 214], tilt: -3 },
      { under: [590, 303], tilt: 4 },
    ] as CardSpot[],
  },
  tall: {
    plan: tallPlan,
    keys: tallKeys,
    horizon: 190,
    cards: [
      { under: [470, 260], tilt: -4, out: [0.27, 965] },
      { under: [563, 193], tilt: 4, out: [0.725, 920] },
      { under: [586, 284], tilt: 3, out: [0.265, 1248] },
      { under: [752, 226], tilt: -4, out: [0.73, 1205] },
    ] as CardSpot[],
  },
};

/**
 * Where the hawk has made it all the way to the left. The shapes burst out at once, and the next upstroke is
 * the last one. A little before this point, the wings start beating again.
 */
const landing = { from: 0.62, until: 0.58 };
const TOP = Math.PI / 2;
const TURN = Math.PI * 2;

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
export type Placed = { cards: { x: number; y: number; tilt: number; size: number; open: number }[]; signLift: number };

/** Seconds since the last frame, or 0 while the river holds still */
type FlyoverMoment = Omit<Moment, "opening"> & { seconds: number };

/** The scroll scene that carries on from the hero: the view climbs, the hawk flies in, and the stats open. */

export class Flyover {
  private readonly tall: boolean;
  private readonly set: (typeof arrangements)["wide" | "tall"];
  private readonly vista: Vista;
  private readonly rivers: Record<"upper" | "lower", { from: number[][]; high: number[][]; look: RiverLook }>;
  /** The wing's beat: a quarter turn is all the way up, and three quarters all the way down. */
  private phase = TOP;
  /** The last upstroke has begun, `raised` is how far it has come, and `gliding` how long it has been over. */
  private rising = false;
  private raised = 0;
  private gliding = 0;
  /** How far the shapes have burst out */
  private burst = 0;
  private started = false;
  /** The last point of the scroll, and how fast it has been moving */
  private seen = 0;
  private speed = 0;

  constructor(
    private readonly scene: Scene,
    private readonly scenery: Scenery,
    private readonly reach: Reach,
    /** How much of the top the page's header covers */
    private readonly header: number,
  ) {
    const { layout, width } = scene;
    this.tall = layout === tallLayout;
    this.set = arrangements[this.tall ? "tall" : "wide"];
    const { plan } = this.set;
    this.vista = new Vista(plan, width / layout.width, reach.height);
    const unfolded = (name: "upper" | "lower", side: 1 | -1) => ({
      ...unfold(layout[name].banks, plan[name], plan.shown[name], side),
      look: longer(layout[name].look),
    });
    this.rivers = { upper: unfolded("upper", -1), lower: unfolded("lower", 1) };
  }

  /** Whether something moves fast enough to need every frame */
  get busy() {
    return this.burst < 1 || this.raised < 1;
  }

  /**
   * The wings beat at their own speed, never at the speed of the scroll. Once the hawk is close, it finishes the
   * beat it is in, and the upstroke that follows opens over the stats and holds. No beat is cut short or repeated.
   */
  private beat(p: number, flown: number, seconds: number) {
    const near = p >= (this.rising ? landing.until : landing.from);
    // Opened in the middle of the page, or with reduced motion, it is already where it would end up.
    if (!this.started || seconds === 0) {
      this.started = true;
      this.seen = p;
      this.speed = 0;
      this.rising = near;
      this.raised = this.burst = near ? 1 : 0;
      this.phase = near ? TOP : TOP + 0.35;
      return;
    }
    this.speed = mixed((p - this.seen) / seconds, this.speed, Math.exp(-seconds * 8));
    this.seen = p;
    this.burst = clamp01(this.burst + seconds * (near ? 2.4 : -3.5));
    if (!near) {
      this.rising = false;
      this.gliding = 0;
      this.raised = Math.max(0, this.raised - seconds * 3.5);
    }
    if (this.rising && this.raised >= 1) {
      this.gliding += seconds;
      return;
    }
    // Small birds seem to beat faster, and the downstroke is quicker than the way back up.
    const step = seconds * (Math.cos(this.phase) < 0 ? 5.2 : 4) * (near ? 1.5 : mixed(1.75, 1.1, flown) * this.timing(p));
    this.phase += step;
    if (!near) return;
    const up = (((this.phase - TURN * 0.75) % TURN) + TURN) % TURN;
    // An upstroke that has barely begun can still be the last one.
    if (!this.rising && this.burst > 0.6 && up < Math.PI * 0.35) this.rising = true;
    if (this.rising) {
      this.raised = clamp01(up / Math.PI);
      if (this.raised >= 1) this.phase = TOP;
    }
  }

  /** On the way in, it beats a little faster or slower, so that its wings are down just after it arrives. */
  private timing(p: number) {
    const left = (landing.from - p) / this.speed + 0.25;
    if (this.speed <= 0.02 || left > 3) return 1;
    const usual = 5.3;
    const toBottom = (((TURN * 0.75 - this.phase) % TURN) + TURN) % TURN;
    const beats = Math.max(0, Math.round((left * usual - toBottom) / TURN));
    return Math.max(0.7, Math.min(1.45, (toBottom + beats * TURN) / (left * usual)));
  }

  /** Draws the moment at `p`, 0 to 1, and says where the stats go on top. */
  draw(c: Canvas, p: number, { time, seconds, text, linkState }: FlyoverMoment): Placed {
    const { plan, keys, horizon, cards } = this.set;
    const { height, floor } = this.reach;
    const { layout, width } = this.scene;
    const stretch = width / layout.width;
    const span = (name: keyof typeof times) => part(p, ...(times[name] as Span));

    // As the viewer climbs, the horizon comes down into sight and the near ground drops away below.
    const rise = smooth(span("rise"));
    const heroShows = 1 - span("fade");
    const sink = (plan.horizon - horizon) * rise;
    const tip = { x: 1 + 0.3 * rise, y: 1 + (plan.horizon / horizon - 1) * rise };
    const tipped = (x: number, y: number): Point => [
      width * 0.3 + (x * stretch - width * 0.3) * tip.x,
      horizon + sink + (y - horizon) * tip.y,
    ];
    const above = plan.horizon - horizon - sink;

    c.fillStyle = "#48708a";
    c.fillRect(0, 0, width, height);
    if (heroShows < 1) {
      c.save();
      c.translate(0, -above);
      this.vista.drawLand(c);
      c.restore();
    }
    const river = (name: "upper" | "lower") => {
      const { from, high, look } = this.rivers[name];
      const pairs = from.map(([ax, ay, bx, by], i) => {
        const [mx, my, nx, ny] = high[i];
        const [a, b] = [tipped(ax, ay), tipped(bx, by)];
        return [mixed(a[0], mx * stretch, rise), mixed(a[1], my, rise), mixed(b[0], nx * stretch, rise), mixed(b[1], ny, rise)];
      });
      drawRiver(c, new River(pairs), look, time);
    };
    const layer = (name: LayerName) => {
      if (heroShows <= 0) return;
      const { x, y, width: w, height: h } = layout.layers[name];
      const [left, top] = tipped(x, y);
      c.globalAlpha = heroShows;
      c.drawImage(this.scenery[name], left, top, w * stretch * tip.x, h * tip.y);
      c.globalAlpha = 1;
    };

    layer("land");
    river("upper");
    layer("shore");
    river("lower");
    // The trees wait until the rivers have nearly reached their new beds.
    const treesShow = span("grow");
    if (treesShow > 0) {
      c.save();
      c.globalAlpha = treesShow;
      c.translate(0, -above);
      this.vista.drawTrees(c);
      c.restore();
    }
    const wordsShow = 1 - part(p, 0.02, 0.08);
    if (wordsShow > 0) {
      c.save();
      c.globalAlpha = wordsShow;
      c.translate(...tipped(0, 0));
      c.scale(tip.x, tip.y);
      for (const word of this.scene.words) {
        const state = linkState(word.text);
        word.float(time, easeOut(state.rest));
        word.draw(c, state);
      }
      c.restore();
    }
    layer("bank");
    if (heroShows > 0) {
      const { banks, look } = layout.pond;
      c.globalAlpha = heroShows;
      drawRiver(c, new River(banks.map(([ax, ay, bx, by]) => [...tipped(ax, ay), ...tipped(bx, by)])), look, time);
      c.globalAlpha = 1;
    }
    layer("near");
    layer("pondLife");
    if (rise > 0) this.vista.drawClouds(c, time, rise);

    if (heroShows > 0) {
      c.save();
      c.globalAlpha = heroShows;
      c.translate(0, rise * 900);
      this.scene.drawGround(c, this.reach);
      c.restore();
    }

    // The signs leave first, the way a page scrolls. The leaves in front drop away as the viewer climbs.
    const leave = smooth(span("leave"));
    const signLift = -leave * height * 1.15;
    const drop = (name: DropletName) => {
      if (leave >= 1) return;
      const { x, y, scale } = layout.droplets[name];
      const droplet = droplets[name];
      c.save();
      c.translate(x * stretch, y + signLift * (name === "applyBy" ? 1.08 : 1));
      c.scale(scale, scale);
      c.translate(-droplet.splash[0], -droplet.splash[1]);
      drawHanging(c, droplet, text, linkState(name), time);
      c.restore();
    };
    drop("applyBy");
    drop("countdown");
    if (heroShows > 0) {
      const { x, y, width: w, height: h } = layout.layers.leaves;
      c.drawImage(this.scenery.leaves, x * stretch, floor - layout.height + y + rise * 900, w * stretch, h * 1.02);
    }
    drop("apply");

    // The hawk. It slows down as it settles into the pose.
    const flown = 1 - (1 - span("fly")) ** 1.6;
    const hawk = follow(keys, flown);
    // Narrow windows get a smaller hawk, so all of it fits.
    hawk.size *= Math.min(1, width / layout.width);
    this.beat(p, flown, seconds);
    const { raised, phase } = this;
    const glide = Math.min(1, this.gliding / 1.5);
    const flying = this.rising ? 1 - smooth(raised) : 1;
    const wings: WingPose = flap(phase, 1, { root: 1, tip: 1 });
    const sway = 0.02 * (1 - Math.cos(this.gliding * 1.4)) * glide;
    wings.root -= sway;
    wings.tip -= sway * 1.8;
    const pose: HawkPose = {
      near: wings,
      far: wings,
      tail: 1 + 0.1 * Math.sin(phase - 1) * flying,
      legs: 0.05 * Math.sin(phase) * flying + 0.012 * Math.sin(this.gliding * 1.4) * glide,
      turn: hawk.turn,
    };
    // The body rises as the wings push down. Then it glides: a slow rise and fall that never stops.
    const bob = 22 * Math.sin(phase + 0.5) * flying + 9 * Math.sin(this.gliding * 1.4) * glide;
    // On short windows the header takes a large part of the sky, so the hawk settles lower.
    const under = Math.max(0, this.header - 215);
    const [bx, by] = breast(hawk.turn);
    const x = hawk.x * width - bx * hawk.size;
    const y = hawk.y * (this.tall ? floor : layout.height) + under * flown + (bob - by) * hawk.size;
    // Fast at first, like an impact
    const burst = 1 - (1 - this.burst) ** 2;
    if (flown > 0) {
      c.save();
      c.translate(x, y);
      c.scale(hawk.size, hawk.size);
      drawShards(c, "back", burst, 0, time);
      drawHawk(c, pose);
      drawShards(c, "front", burst, 0, time);
      c.restore();
    }

    // The stats sit under the wing and come into view with it, one after the other.
    const placed = cards.map(({ under, tilt, out }, i) => {
      const shown = smooth(part(raised, 0.4 + i * 0.07, 0.76 + i * 0.07));
      const { point, open } = underWing(wings, under);
      const [ux, uy] = [x + (point[0] - 430) * 1.48 * hawk.size, y + (point[1] - 250) * 1.48 * hawk.size];
      if (!out) return { x: ux, y: uy, tilt, size: 0.6 + 0.4 * shown + 0.16 * Math.sin(Math.PI * shown), open: mixed(Math.min(shown * 1.4, Math.max(0, open)), 1, smooth(part(raised, 0.8, 1))) };
      const drift = 5 * Math.sin(time * 1.1 + i * 1.9) * shown;
      return {
        x: mixed(ux, out[0] * width, shown),
        y: mixed(uy, out[1], shown) + drift,
        tilt: tilt + (1 - shown) * (i % 2 ? 24 : -24),
        size: 0.3 + 0.7 * shown,
        open: shown > 0 ? 1 : 0,
      };
    });
    return { cards: placed, signLift };
  }
}
