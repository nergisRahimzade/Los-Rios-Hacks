import { clamp01, smooth, type Point } from "@/lib/river/shapes";
import type { BeaverPose } from "./beaver";

/** How deep it sits while it only peeks out of the water, and at its deepest */
const PEEK = 218;
const DIVE = 236;

/** Seconds that it peeks before it comes up by itself */
const SHY = 3.5;
/** Seconds for each part of a dive */
const DOWN = 0.4;
const UP = 0.95;
/** Seconds of chewing that one leaf lasts */
const MEAL = 17;
/** A few quick bites, and then a rest */
const BITE = 0.36;
const BITES = 6;
const REST = 0.9;
/** Seconds that it looks at a new leaf first */
const LOOK = 0.55;

/** What the beaver looks at, as a direction from its eyes, and whether that is ready to be grabbed */
export type Lure = { gaze: Point; near: boolean };

type Doing =
  /** Only its eyes and ears are out of the water. */
  | "peek"
  /** Eating a leaf with its eyes closed */
  | "munch"
  /** Watching a leaf that drifts toward it */
  | "watch"
  | "dive"
  | "rise";

/** What it's looking at while nothing else happens: the questions, the schedule, and the visitor's way down */
const glances: Point[] = [[-0.8, -0.4], [-0.8, -0.4], [0.8, -0.4], [0, 0.5]];

export const munching: BeaverPose = { sink: 0, eyes: 0, gaze: [0, 0], tilt: 0, bite: 0, eaten: 0.17 };

/**
 * What the beaver is up to. It peeks out of the water until a leaf comes, or until it isn't shy anymore. Then it
 * pops up with a leaf and munches. Whenever a leaf is finished, or another one comes, it dives for that one.
 */
export class Mood {
  private doing: Doing = "peek";
  /** Seconds since that began */
  private since = 0;
  private time = 0;
  private sink = PEEK;
  private divedFrom = PEEK;
  /** Seconds under water before it comes up */
  private under = 0;
  private eyes = 1;
  private gaze: Point = [0, 0];
  private tilt = 0;
  private bite = 0;
  private chewed = 0;
  private blink = 0;
  private nextBlink = 1.5;
  /** Seconds since it broke through the surface */
  splash = Infinity;

  /** Where it starts for visitors who arrive right in front of it */
  settle() {
    this.start("munch");
    // Past its look at the leaf
    this.since = LOOK;
    this.sink = 0;
    this.eyes = 0;
    this.chewed = munching.eaten * MEAL;
    this.splash = Infinity;
  }

  get diving() {
    return this.doing === "dive";
  }

  /** It moves fast, so every frame counts. */
  get lively() {
    return this.doing === "dive" || this.doing === "rise";
  }

  private start(doing: Doing) {
    this.doing = doing;
    this.since = 0;
  }

  private dive(under: number) {
    this.divedFrom = this.sink;
    this.under = under;
    this.start("dive");
  }

  /** While nobody has `seen` it yet, it goes on peeking. */
  move(seconds: number, lure: Lure | null, seen: boolean) {
    this.since = this.doing === "peek" && !seen ? 0 : this.since + seconds;
    this.time += seconds;
    this.splash += seconds;
    const { since } = this;
    let goal: Point = [0, 1];
    let open = 1;
    let bite = 0;

    if (this.doing === "peek") {
      goal = lure?.gaze ?? glances[Math.floor(this.time / 1.3) % glances.length];
      this.sink = PEEK + 5 * Math.sin(this.time * 1.8);
      if (lure ? lure.near && since > 0.8 : since > SHY) this.dive(0.35);
    } else if (this.doing === "munch") {
      if (lure) this.start("watch");
      else if (this.chewed >= MEAL) {
        // It looks at its empty paws, and gets another one.
        if (since > 0.9) this.dive(0.8);
      } else if (since > LOOK) {
        open = 0;
        const part = (since - LOOK) % (BITES * BITE + REST);
        if (part < BITES * BITE) {
          bite = Math.sin((Math.PI * part) / BITE) ** 2;
          this.chewed += seconds;
          if (this.chewed >= MEAL) this.since = 0;
        }
      }
      this.sink *= Math.exp(-seconds * 8);
    } else if (this.doing === "watch") {
      if (!lure) this.start("munch");
      else {
        goal = lure.gaze;
        if (lure.near && since > 0.5) this.dive(0.3);
      }
      this.sink *= Math.exp(-seconds * 8);
    } else if (this.doing === "dive") {
      this.sink = this.divedFrom + (DIVE - this.divedFrom) * smooth(since / DOWN);
      if (since > DOWN + this.under) {
        this.chewed = 0;
        this.splash = -0.1;
        this.start("rise");
      }
    } else {
      // Up past its resting height, and back down
      const t = since / UP;
      this.sink = t < 0.42 ? DIVE - (DIVE + 38) * Math.sin((Math.PI / 2) * (t / 0.42)) : -38 * (1 - smooth((t - 0.42) / 0.58));
      if (t >= 1) {
        this.sink = 0;
        this.start("munch");
      }
    }

    const toward = (now: number, to: number, speed: number) => now + (to - now) * (1 - Math.exp(-seconds * speed));
    this.gaze = [toward(this.gaze[0], goal[0], 9), toward(this.gaze[1], goal[1], 9)];
    this.eyes += Math.max(-seconds * 6, Math.min(seconds * 8, open - this.eyes));
    this.bite = bite;
    const lean = open ? this.gaze[0] * 0.05 : 0.025 * Math.sin(this.time * 0.9);
    this.tilt = toward(this.tilt, lean, 5);
    this.blink += seconds;
    if (this.blink > this.nextBlink && !this.lively) {
      this.blink = 0;
      this.nextBlink = 2 + ((this.time * 7.3) % 2.4);
    }
  }

  get pose(): BeaverPose {
    const lids = this.blink > 0.24 ? 1 : Math.abs(this.blink - 0.12) / 0.12;
    return {
      sink: this.sink,
      eyes: Math.min(this.eyes, lids),
      gaze: this.gaze,
      tilt: this.tilt,
      bite: this.bite,
      eaten: clamp01(this.chewed / MEAL),
    };
  }

  get crumbs() {
    return this.doing === "munch" && this.eyes < 0.2 && this.chewed < MEAL ? this.time : null;
  }
}
