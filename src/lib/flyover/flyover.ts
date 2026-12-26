import { mixed } from "@/lib/falcon/ink";
import { drawHawk, onWing, type HawkPose } from "@/lib/hawk/hawk";
import { drawHanging, droplets, type DropletName } from "@/lib/river/droplets";
import { drawRiver, River, type Ribbon, type RiverLook } from "@/lib/river/river";
import type { LayerName, Moment, Reach, Scene, Scenery } from "@/lib/river/scene";
import { clamp01, easeOut, smooth, type Canvas, type Point } from "@/lib/river/shapes";
import { tallLayout } from "@/lib/river/tall-layout";
import { drawShards } from "./shards";
import { tallPlan, unfold, Vista, widePlan } from "./vista";

/** The part of a stretch of scrolling that has passed, 0 to 1. */
const part = (p: number, from: number, to: number) => clamp01((p - from) / (to - from));

/**
 * A moment of the flight: the breast's x and y as parts of the stage, the hawk's size, how far it turns from the
 * side view toward the viewer, how far its nose points up, how far its near wing dips, and how strong its strokes are.
 */
type Key = [at: number, x: number, y: number, size: number, yaw: number, pitch: number, roll: number, power: number];

/** A smooth path through the keys, which are not evenly spaced. It comes to rest at the last one. */
function follow(keys: Key[], at: number) {
  const last = keys.length - 1;
  let i = 0;
  while (i < last - 1 && keys[i + 1][0] < at) i++;
  const [a, b] = [keys[i], keys[i + 1]];
  const span = b[0] - a[0];
  const t = clamp01((at - a[0]) / span);
  const read = (k: number) => {
    // The size grows by the same part of itself, the way something looks when it comes closer.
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
  return { x: read(1), y: read(2), size: read(3), yaw: read(4), pitch: read(5), roll: read(6), power: clamp01(read(7)) };
}

/**
 * A stat's spot on the near wing, in the pixels of the sketch. On phones the wing is too small to read
 * from, so each stat slides out from there to a place of its own: a part of the width, and units down.
 */
export type CardSpot = { on: Point; tilt: number; out?: Point };

/**
 * Coby's sketch: it comes out of the upper right with its wings up, dives toward the viewer in a wide banked glide,
 * sweeps low to the left, and pulls up into the side view.
 */
const wideKeys: Key[] = [
  [0, 0.965, 0.33, 0.014, 1.4, 0, 0, 1],
  [0.22, 0.875, 0.5, 0.09, 1.3, -0.08, 0.06, 1],
  [0.5, 0.7, 0.62, 0.34, 1.05, -0.3, 0.5, 0.3],
  [0.76, 0.505, 0.67, 0.58, 0.72, -0.06, 0.3, 0.55],
  [1, 0.386, 0.565, 0.88, 0.3, 0.05, 0, 0.4],
];
const tallKeys: Key[] = [
  [0, 0.955, 0.25, 0.014, 1.4, 0, 0, 1],
  [0.22, 0.86, 0.32, 0.07, 1.3, -0.08, 0.06, 1],
  [0.5, 0.64, 0.4, 0.24, 1.05, -0.3, 0.5, 0.3],
  [0.76, 0.44, 0.4, 0.36, 0.72, -0.06, 0.3, 0.6],
  [1, 0.315, 0.35, 0.47, 0.3, 0.05, 0, 0.4],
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
      { on: [752, 532], tilt: -4 },
      { on: [990, 350], tilt: 3 },
      { on: [1388, 430], tilt: -4 },
      { on: [1138, 572], tilt: 4 },
    ] as CardSpot[],
  },
  tall: {
    plan: tallPlan,
    keys: tallKeys,
    horizon: 190,
    cards: [
      { on: [760, 560], tilt: -4, out: [0.27, 1020] },
      { on: [1000, 372], tilt: 4, out: [0.725, 975] },
      { on: [1160, 610], tilt: 3, out: [0.265, 1303] },
      { on: [1370, 420], tilt: -4, out: [0.73, 1260] },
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

/** Seconds since the last frame, or 0 for visitors who ask for less motion */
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
   * beat it is in, and the upstroke that follows opens into the pose with the stats and holds. No beat is cut short or repeated.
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
    const open = this.rising ? smooth(raised) : 0;
    const { yaw, pitch, roll } = hawk;
    const power = hawk.power * flying;
    /** Every part answers the wings a little later than the one before it: the body, the head, and then the tail. */
    const answer = (late: number) => Math.sin(phase + 0.7 - late) * power;
    const breath = (late: number) => Math.sin(this.gliding * 1.4 - late) * glide;
    const pose: HawkPose = {
      phase,
      power: hawk.power,
      open,
      sway: 0.05 * breath(0),
      time,
      wind: mixed(0.4, 1, flying),
      body: { yaw, pitch: pitch + 0.07 * answer(0) + 0.012 * breath(0.4), roll: roll + 0.05 * Math.sin(phase * 0.5) * flying },
      // The head stays level and looks where the hawk is going, and in the end at the visitor.
      neck: { yaw: mixed(-0.12, 0.3, smooth(flown)), pitch: -0.55 * pitch - 0.09 * answer(0.5) - 0.02 * breath(0.9), roll: -0.55 * roll },
      rear: { yaw: 0.25 * roll, pitch: mixed(0.05, 0.2, flown) + 0.16 * answer(1.3) + 0.03 * breath(1.2), roll: 0.35 * roll },
      // It fans its tail out to slow down.
      fan: 0.9 + 0.35 * Math.sin(Math.PI * raised) + 0.2 * Math.abs(roll) + 0.1 * open,
      legs: 0.25 + 0.25 * answer(1) * 0.5 + 0.6 * Math.sin(Math.PI * raised),
    };
    // The body rises as the wings push down. Then it glides: a slow rise and fall that never stops.
    const bob = 22 * Math.sin(phase + 0.5) * flying + 9 * Math.sin(this.gliding * 1.4) * glide;
    // On short windows the header takes a large part of the sky, so the hawk settles lower.
    const under = Math.max(0, this.header - 215);
    const x = hawk.x * width;
    const y = hawk.y * (this.tall ? floor : layout.height) + under * flown + bob * hawk.size;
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

    // The stats open on the raised wing, one after the other. They hold still while the hawk breathes, so they are easy to read.
    const level = { yaw: 0, pitch: 0, roll: 0 };
    const [, , , , yawEnd, pitchEnd, rollEnd] = keys[keys.length - 1];
    const resting: HawkPose = { ...pose, body: { yaw: yawEnd, pitch: pitchEnd, roll: rollEnd }, neck: level, rear: level };
    const placed = cards.map(({ on, tilt, out }, i) => {
      const shown = smooth(part(raised, 0.4 + i * 0.07, 0.76 + i * 0.07));
      const [dx, dy] = onWing(c, on, resting);
      const [ux, uy] = [x + dx * hawk.size, y + dy * hawk.size];
      if (!out) return { x: ux, y: uy, tilt, size: 0.6 + 0.4 * shown + 0.16 * Math.sin(Math.PI * shown), open: Math.min(1, shown * 1.4) };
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
