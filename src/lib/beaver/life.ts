import { clamp01, smooth, type Point } from "@/lib/river/shapes";
import { framesOf, mouthOf, rest, type Pose } from "./beaver";
import { add, within, type Vec } from "./space";

type Key = keyof Pose;
type Goal = Partial<Pose>;

/** How quickly each part of it follows. Everything else follows at 6.5. */
const pace: Partial<Record<Key, number>> = {
  headYaw: 8.5,
  headPitch: 8.5,
  headLean: 8.5,
  left: 11,
  right: 11,
  kickLeft: 12,
  kickRight: 12,
  tail: 9,
  mouth: 15,
  puff: 10,
  gaze: 14,
  ears: 10,
  leaf: 16,
};
/** Under 1 it swings a little past its goal, which makes it look soft and heavy. */
const SOFT = 0.72;

const keys = Object.keys(rest) as Key[];
const listed = (value: number | number[]) => (typeof value === "number" ? [value] : value);

const lap = Math.PI * 2;

/** Something that lies in the water beside it, or drifts by */
export type Treat = { at: Vec; ready: boolean; taken: boolean };

type Splash = { at: Vec; strength: number; wide: number };

type Act = {
  length: number;
  /** Its goals at `t` seconds into the act */
  goal: (t: number) => Goal;
  /** Moments when something happens once */
  cues?: [at: number, happens: () => void][];
  /** At its end, unless something else comes in between */
  done?: () => void;
  /** The act goes on for as long as this holds. */
  until?: () => boolean;
};

type ActName =
  | "peek"
  | "popUp"
  | "look"
  | "munch"
  | "float"
  | "floatMunch"
  | "roll"
  | "shake"
  | "wash"
  | "swim"
  | "yawn"
  | "take"
  | "gulp"
  | "full"
  | "pet"
  | "tummy"
  | "slap";

const up: Goal = { at: [0, 14, 0], pitch: 0.12 };

/** On its back, with its head on one side: 1 is left, and -1 is right */
const onBack = (side: number, roll = 0): Goal => ({
  at: [side * 96, 26, 0],
  yaw: side * 1.28,
  pitch: 1.46,
  roll: -side * 0.52 + roll,
  headYaw: -side * 0.62,
  headPitch: -0.22,
  headLean: side * 0.42,
  left: [-88, 10, 190],
  right: [88, 10, 190],
  kickLeft: 0.75,
  kickRight: 0.75,
  tail: 0.5,
});

/** What it does between leaves, one after the other */
const habits: ActName[] = ["look", "roll", "wash", "swim", "float", "slap", "roll", "yawn", "float", "swim"];

export class Life {
  /** Where every number is, and how fast it's going */
  private now: Record<Key, number[]>;
  private speed: Record<Key, number[]>;
  private act: Act;
  private name: ActName = "peek";
  private since = 0;
  private time = 0;
  private side = 1;
  private turn = 0;
  private rolls = 0;
  private rippled = 0;
  private blink = 1;
  /** How open its eyes would be without blinking */
  private open = 1;
  private nextBlink = 2;
  private leafIn = 0;
  private eaten = 0;
  private stuffedWith = 0;
  /** Where a hand strokes it, and for how many seconds it has */
  private hand: Point | null = null;
  private petted = 0;
  /** What the stage has to draw around it */
  readonly splashes: Splash[] = [];
  readonly ripples: { at: Vec; from: number; to: number }[] = [];
  /** How hard it shakes the water off, 0 to 1 */
  wetShake = 0;
  crumbs = false;

  constructor(private readonly treats: () => Treat[]) {
    this.now = Object.fromEntries(keys.map((key) => [key, [...listed(rest[key])]])) as Record<Key, number[]>;
    this.speed = Object.fromEntries(keys.map((key) => [key, listed(rest[key]).map(() => 0)])) as Record<Key, number[]>;
    this.act = this.acts.peek();
    this.jump(this.act.goal(0));
  }

  private jump(goal: Goal) {
    for (const key of Object.keys(goal) as Key[]) this.now[key] = [...listed(goal[key]!)];
  }

  get pose(): Pose {
    const pose = Object.fromEntries(
      keys.map((key) => [key, typeof rest[key] === "number" ? this.now[key][0] : [...this.now[key]]]),
    ) as unknown as Pose;
    pose.eaten = this.eaten;
    pose.puff = clamp01(pose.puff);
    pose.mouth = clamp01(pose.mouth);
    pose.leaf = clamp01(pose.leaf);
    return pose;
  }

  private start(name: ActName) {
    // After a whole turn it's back where it was.
    for (const key of ["yaw", "roll"] as const) this.now[key][0] -= lap * Math.round(this.now[key][0] / lap);
    this.name = name;
    this.act = this.acts[name]();
    this.since = 0;
  }

  /** Skips ahead to where it munches, for visitors who arrive right in front of it, or who want less motion */
  settle() {
    this.leafIn = 1;
    this.eaten = 0.12;
    this.start("munch");
    this.splashes.length = 0;
    for (let i = 0; i < 100; i++) this.move(1 / 60, true);
    // Its mouth is closed and its leaf is whole enough to see.
    this.eaten = 0.14;
    this.splashes.length = 0;
    this.ripples.length = 0;
  }

  /** It has a leaf, or its cheeks are full. */
  get fed() {
    return this.holding || this.stuffedWith > 0;
  }

  get petting() {
    return this.name === "pet" || this.name === "tummy";
  }

  /** It moves fast, so every frame counts. */
  get lively() {
    const { at, roll, yaw, pitch, left } = this.speed;
    return (
      Math.hypot(...at) > 60 ||
      Math.abs(roll[0]) + Math.abs(yaw[0]) + Math.abs(pitch[0]) > 0.5 ||
      Math.hypot(...left) > 160 ||
      this.petting
    );
  }

  stroke(at: Point | null) {
    this.hand = at;
  }

  private splash(at: Vec, strength: number, wide: number) {
    this.splashes.push({ at, strength, wide });
  }

  private get holding() {
    return this.leafIn > 0 && this.eaten < 1;
  }

  /** How many leaves lie in front of it */
  private get waiting() {
    return this.treats().filter((treat) => treat.ready && !treat.taken).length;
  }

  /** What comes next. Food first, then whatever it hasn't done for the longest. */
  private next(): ActName {
    const { waiting } = this;
    if (this.name === "peek") return "popUp";
    if (this.name === "take") return waiting || this.stuffedWith ? "gulp" : "munch";
    if (this.name === "gulp") return waiting ? "take" : "full";
    if (this.name === "roll") return "shake";
    if (this.name === "pet" && !this.holding) return "look";
    if (this.name === "popUp" && this.holding) return "munch";
    // With more on the way, the rest of its leaf goes into its cheeks.
    if (waiting && this.holding) return "gulp";
    if (waiting && !this.holding) return "take";
    if (this.holding) return this.name === "munch" ? "floatMunch" : "munch";
    return habits[this.turn++ % habits.length];
  }

  /** Its paws bring the leaf to its mouth, wherever its head is. */
  private atMouth(): Pick<Pose, "left" | "right"> {
    const { body, head } = framesOf(this.pose);
    const mouth = mouthOf(head);
    const inBody = (p: Vec) => within(body, add(p, body.at, -1));
    const low = add(add(mouth, head.up, -88), head.front, 26);
    return { left: inBody(add(low, head.right, -36)), right: inBody(add(low, head.right, 36)) };
  }

  /** A few quick bites, and then a rest */
  private chew(t: number, bites = 6, rest = 0.9) {
    const part = t % (bites * 0.36 + rest);
    return part < bites * 0.36 ? Math.sin((Math.PI * part) / 0.36) ** 2 : 0;
  }

  private readonly acts: Record<ActName, () => Act> = {
    peek: () => ({
      length: 2.6,
      goal: (t) => ({ at: [0, -232 + 5 * Math.sin(t * 2), 0], gaze: [t % 2.6 < 1.3 ? -0.8 : 0.8, -0.3], pitch: 0 }),
    }),
    popUp: () => ({
      length: 1.5,
      goal: (t) =>
        t < 0.3
          ? { at: [0, -330, 0], eyes: 0 }
          : { ...up, at: [0, t < 0.62 ? 96 : 14, 0], eyes: t > 0.8 ? 1 : 0, headPitch: t < 0.8 ? 0.25 : 0 },
      cues: [
        [0.42, () => this.splash([0, 0, 40], 1, 280)],
        [
          0.3,
          () => {
            this.leafIn = 1;
            this.eaten = 0;
          },
        ],
      ],
    }),
    look: () => {
      const way = this.time % 2 > 1 ? 1 : -1;
      return {
        length: 3.4,
        goal: (t) => {
          const side = t < 1.5 ? -way : t < 2.9 ? way : 0;
          return {
            ...up,
            yaw: side * 0.22,
            headYaw: side * 0.42,
            headLean: -side * 0.16,
            gaze: [side * 0.7, t < 1.5 ? -0.5 : -0.1],
            left: [-70, 12, 210],
            right: [70, 12, 210],
          };
        },
      };
    },
    munch: () => ({
      length: 4.5,
      goal: (t) => {
        const bite = t > 0.5 ? this.chew(t - 0.5) : 0;
        return {
          ...up,
          pitch: 0.16,
          headLean: 0.07 * Math.sin(t * 1.4),
          headPitch: -0.04,
          eyes: t < 0.4 ? 1 : 0,
          gaze: [0, 0.8],
          bite,
          puff: 0.16 + 0.1 * Math.sin(t * 9),
          ...this.atMouth(),
        };
      },
    }),
    float: () => {
      const { side } = this;
      return {
        length: 6,
        goal: (t) => {
          const kick = Math.sin(t * 5);
          const peek = t > 2.2 && t < 3.8;
          return {
            ...onBack(side),
            at: [side * 96 + 14 * Math.sin(t * 0.9), 26, 0],
            yaw: side * (1.28 + 0.12 * Math.sin(t * 0.8)),
            kickLeft: 0.7 + 0.3 * kick,
            kickRight: 0.7 - 0.3 * kick,
            eyes: peek ? 1 : 0,
            gaze: [-side * 0.5, -0.4],
            headLean: side * (0.42 + (peek ? 0.14 : 0)),
            left: [-96 + 6 * kick, 4, 188],
            right: [96 + 6 * kick, 4, 188],
          };
        },
      };
    },
    floatMunch: () => {
      const { side } = this;
      return {
        length: 6,
        goal: (t) => {
          const bite = t > 1 ? this.chew(t - 1) : 0;
          const kick = Math.sin(t * 3.4);
          return {
            ...onBack(side),
            at: [side * 96 + 12 * Math.sin(t * 0.9), 26, 0],
            kickLeft: 0.7 + 0.25 * kick,
            kickRight: 0.7 - 0.25 * kick,
            eyes: 0,
            bite,
            puff: 0.16 + 0.1 * Math.sin(t * 9),
            ...this.atMouth(),
          };
        },
        until: () => this.eaten < 1 && !this.waiting,
      };
    },
    roll: () => {
      const { side } = this;
      // Once around, and the next time twice
      const turns = (this.rolls++ % 2) + 1;
      const begin = 0.9;
      const long = 0.7 + 1.05 * turns;
      return {
        length: begin + long + 0.7,
        goal: (t) => {
          const part = clamp01((t - begin) / long);
          const around = (part < 0.5 ? 2 * part * part : 1 - 2 * (1 - part) ** 2) * turns;
          const under = around % 1 > 0.14 && around % 1 < 0.8;
          const tucked = part > 0 && part < 1;
          const hump = Math.sin(part * Math.PI);
          return {
            ...onBack(side, -side * around * lap),
            headYaw: -side * (under ? 0.1 : 0.62),
            headLean: side * (under ? 0.05 : 0.42),
            eyes: t < 0.6 ? 1 : 0,
            gaze: [-side * 0.4, 0.2],
            at: [side * (96 - 60 * hump), 26 + 18 * hump, -20 * hump],
            left: [tucked ? -70 : -88, tucked ? 30 : 10, 188],
            right: [tucked ? 70 : 88, tucked ? 30 : 10, 188],
            puff: under ? 0.7 : 0,
            kickLeft: 0.4,
            kickRight: 0.4,
            tail: 0.1,
          };
        },
        cues: Array.from({ length: turns }, (_, i): [number, () => void] => [
          begin + (long * (i + 0.72)) / turns,
          () => this.splash([side * 60, 0, 60], 0.7, 370),
        ]),
        done: () => (this.side = -side),
      };
    },
    shake: () => ({
      length: 1.9,
      goal: (t) => {
        const strength = smooth(t / 0.5 - 0.6) * smooth((1.35 - t) / 0.4);
        const swing = Math.sin(t * 26);
        this.wetShake = strength;
        return {
          ...up,
          headYaw: 0.42 * swing * strength,
          headLean: 0.34 * Math.cos(t * 26) * strength,
          eyes: t < 1.4 ? 0 : 1,
          left: [-80, 6, 200],
          right: [80, 6, 200],
          ears: 0.6 * strength,
        };
      },
    }),
    wash: () => ({
      length: 4,
      goal: (t) => {
        const rub = Math.sin(t * 9);
        const { body, head } = framesOf(this.pose);
        const inBody = (p: Vec) => within(body, add(p, body.at, -1));
        const cheek = (side: number, circle: number): Vec =>
          inBody(
            add(
              add(add(head.at, head.right, side * (128 + 16 * Math.cos(circle))), head.up, -58 + 24 * Math.sin(circle)),
              head.front,
              150,
            ),
          );
        if (t > 3.3) return { ...up, eyes: 1, gaze: [0, 0.2], left: [-70, 12, 210], right: [70, 12, 210], headLean: 0.1 };
        return {
          ...up,
          pitch: 0.18,
          headLean: 0.12 * Math.sin(t * 3),
          eyes: 0,
          puff: 0.12 + 0.12 * rub,
          left: cheek(-1, t * 9),
          right: cheek(1, t * 9 + 1),
          ears: 0.35,
        };
      },
    }),
    swim: () => {
      const { side } = this;
      const long = 4.6;
      return {
        length: long + 0.4,
        goal: (t) => {
          // Once around its pond, on its belly, with its head up
          const part = clamp01(t / long);
          const way = lap * (0.6 * smooth(part) + 0.4 * part);
          const [wide, deep] = [170, 150];
          const heading = -side * (way + Math.PI / 2);
          const flat = smooth(part * 9) * smooth((1 - part) * 7);
          const kick = Math.sin(t * 9);
          return {
            at: [-side * wide * Math.sin(way), 14 + 46 * flat, -deep * (1 - Math.cos(way))],
            yaw: heading + (side * Math.PI * (1 - flat)) / 2,
            pitch: 0.12 - 1.27 * flat,
            headPitch: 1.1 * flat,
            headYaw: 0,
            gaze: [0, -0.2],
            left: [-120, 40 + 30 * kick, 110],
            right: [120, 40 - 30 * kick, 110],
            kickLeft: 0.2 + 0.4 * kick,
            kickRight: 0.2 - 0.4 * kick,
            tail: 0.1 + 0.25 * Math.sin(t * 6),
            tailSide: 0.2 * Math.sin(t * 6),
          };
        },
      };
    },
    slap: () => {
      const { side } = this;
      const pose: Goal = {
        at: [side * 70, 60, -20],
        yaw: side * -1.0,
        pitch: -1.15,
        headPitch: 1.12,
        headYaw: side * 0.55,
        left: [-120, 40, 110],
        right: [120, 40, 110],
        kickLeft: 0.2,
        kickRight: 0.2,
      };
      return {
        length: 2.6,
        goal: (t) => ({
          ...pose,
          tail: t < 1.1 ? 1.25 * smooth(t / 0.9) : t < 1.7 ? -0.35 : 0.1,
          eyes: t > 1.05 && t < 1.9 ? 0 : 1,
          gaze: [side * 0.5, 0],
          mouth: t > 1.2 && t < 2.2 ? 0.7 : 0,
        }),
        cues: [[1.2, () => this.splash([side * 350, 0, -130], 1, 90)]],
      };
    },
    yawn: () => ({
      length: 3,
      goal: (t) => {
        const open = smooth((t - 0.4) / 0.6) * smooth((2 - t) / 0.4);
        return {
          ...up,
          pitch: 0.12 + 0.14 * open,
          headPitch: 0.16 * open,
          mouth: open,
          eyes: t > 0.4 && t < 2.6 ? 0 : 1,
          left: [-150 * open - 70 * (1 - open), 12 + 130 * open, 180],
          right: [70, 12, 210],
          headLean: 0.12 * open,
          ears: 0.6 * open,
          gaze: [0, 0.3],
        };
      },
    }),
    take: () => {
      const treat = this.treats().find((one) => one.ready && !one.taken) ?? null;
      const eager = this.stuffedWith > 0 ? 0.6 : 1;
      return {
        length: 1.35 * eager,
        goal: (time) => {
          const t = time / eager;
          if (!treat) return up;
          const side = Math.sign(treat.at[0]) || 1;
          const { body } = framesOf(this.pose);
          const reach = within(body, add([treat.at[0], 14, treat.at[2]], body.at, -1));
          const lean: Goal = {
            at: [side * 60, 14, 20],
            yaw: side * 0.5,
            pitch: -0.12,
            lean: -side * 0.16,
            headYaw: side * 0.2,
            headPitch: -0.12,
            gaze: [side * 0.6, 0.7],
            mouth: 0.45,
            ears: 0,
          };
          if (t < 0.85)
            return {
              ...lean,
              left: t < 0.35 ? [-70, 12, 210] : add(reach, [-34, 0, 0]),
              right: t < 0.35 ? [70, 12, 210] : add(reach, [34, 0, 0]),
            };
          return { ...up, headPitch: 0, mouth: 0, ...this.atMouth() };
        },
        cues: [
          [
            0.8 * eager,
            () => {
              if (treat) treat.taken = true;
              this.leafIn = 1;
              this.eaten = 0;
              this.now.leaf[0] = 0.5;
            },
          ],
        ],
      };
    },
    gulp: () => ({
      length: 0.95,
      goal: (t) => ({
        ...up,
        headPitch: 0.1,
        eyes: 1,
        gaze: [0.5 * Math.sign(this.treats().find((one) => !one.taken)?.at[0] ?? 0), 0.5],
        bite: Math.sin(t * 14) ** 2,
        puff: clamp01(0.3 * this.stuffedWith + 0.35 * smooth(t / 0.8)),
        ...this.atMouth(),
      }),
      cues: [
        [
          0.9,
          () => {
            this.eaten = 1;
            this.leafIn = 0;
            this.stuffedWith = Math.min(3, this.stuffedWith + 1);
          },
        ],
      ],
    }),
    full: () => {
      const cheeks = clamp01(0.35 + 0.25 * this.stuffedWith);
      return {
        length: 6.5,
        goal: (t) => {
          const left = 1 - smooth((t - 1.4) / 4.4);
          if (t > 5.9) {
            this.stuffedWith = 0;
          }
          const chew = Math.sin(t * 8.5);
          return {
            ...up,
            pitch: 0.2,
            headLean: 0.1 * Math.sin(t * 2),
            eyes: t < 1 ? 1 : 0,
            gaze: [0, 0.1],
            bite: 0.3 * Math.max(0, chew),
            puff: cheeks * left + 0.08 * chew * left,
            left: [-92, -10, 200],
            right: [92, -10, 200],
            kickLeft: 0,
            kickRight: 0,
          };
        },
      };
    },
    pet: () => ({
      length: 0.8,
      goal: (t) => {
        const x = Math.max(-1, Math.min(1, (this.hand?.[0] ?? 0) / 200));
        const wiggle = Math.sin(t * 7);
        if (!this.hand && t > 0.6) return { ...up, eyes: 1, gaze: [0, 0.1] };
        return {
          ...up,
          at: [x * 26, 20 + 5 * wiggle, 0],
          headLean: -x * 0.24 + 0.05 * wiggle,
          headYaw: x * 0.18,
          headPitch: 0.1,
          eyes: 0,
          ears: 1,
          puff: 0.12,
          mouth: 0.35,
          tail: 0.3 * wiggle,
          left: [-74, 26 + 8 * wiggle, 206],
          right: [74, 26 - 8 * wiggle, 206],
        };
      },
      until: () => this.hand !== null && this.petted < 2.4,
    }),
    tummy: () => {
      const { side } = this;
      return {
        length: 1.6,
        goal: (t) => {
          const kick = Math.sin(t * 15);
          return {
            ...onBack(side),
            headLean: side * (0.5 + 0.06 * Math.sin(t * 5)),
            eyes: 0,
            ears: 1,
            mouth: 0.6,
            kickLeft: 0.7 + 0.35 * kick,
            kickRight: 0.7 - 0.35 * kick,
            left: [-140, 70, 170],
            right: [140, 70, 170],
          };
        },
        until: () => this.hand !== null,
      };
    },
  };

  /** While nobody has `seen` it yet, it goes on peeking. */
  move(seconds: number, seen: boolean) {
    this.time += seconds;
    this.since += seconds;
    if (this.name === "peek" && !seen) this.since %= 1.3;
    const before = this.since - seconds;
    this.wetShake = 0;

    // A hand is more interesting than anything but a mouthful.
    const { petting } = this;
    if (this.hand && !petting && !["peek", "popUp", "take", "gulp", "roll"].includes(this.name)) {
      this.petted = 0;
      if (["float", "floatMunch"].includes(this.name)) this.start("tummy");
      else this.start("pet");
    }
    if (petting && this.hand) this.petted += seconds;

    for (const [at, happens] of this.act.cues ?? []) if (before < at && this.since >= at) happens();
    const goal: Goal = {
      yaw: 0,
      roll: 0,
      lean: 0,
      headYaw: 0,
      headPitch: 0,
      headLean: 0,
      eyes: 1,
      gaze: [0, 0],
      mouth: 0,
      bite: 0,
      puff: 0,
      ears: 0,
      kickLeft: 0,
      kickRight: 0,
      tail: 0,
      tailSide: 0,
      ...this.act.goal(this.since),
    };
    goal.leaf = this.holding ? 1 : 0;
    if (this.holding && !goal.left) Object.assign(goal, this.atMouth());

    this.blink += seconds;
    if (this.blink > this.nextBlink) {
      this.blink = 0;
      this.nextBlink = 2 + ((this.time * 7.3) % 2.6);
    }
    const lids = this.blink < 0.2 ? Math.abs(this.blink - 0.1) / 0.1 : 1;

    for (const key of keys) {
      const to = listed((goal[key] ?? rest[key]) as number | number[]);
      const [now, speed] = [this.now[key], this.speed[key]];
      if (key === "eyes") {
        this.open += Math.max(-seconds * 7, Math.min(seconds * 9, to[0] - this.open));
        now[0] = Math.min(this.open, lids);
        continue;
      }
      if (key === "bite" || key === "eaten") {
        now[0] = to[0];
        continue;
      }
      const fast = pace[key] ?? 6.5;
      // Small steps keep the springs steady on slow screens.
      const steps = Math.ceil(seconds / 0.009);
      const step = seconds / steps;
      for (let n = 0; n < steps; n++) {
        for (let i = 0; i < now.length; i++) {
          speed[i] += (fast * fast * (to[i] - now[i]) - 2 * SOFT * fast * speed[i]) * step;
          now[i] += speed[i] * step;
        }
      }
    }
    this.ripple(seconds);
    if (this.holding && (goal.bite ?? 0) > 0.02)
      this.eaten = Math.min(1, this.eaten + seconds / (this.name === "gulp" ? 1.4 : 6.5));
    this.crumbs = this.holding && (goal.bite ?? 0) > 0.02;
    if (this.eaten >= 1) this.leafIn = 0;

    if (this.since >= this.act.length && !this.act.until?.()) {
      this.act.done?.();
      if (this.name === "pet" && this.hand && this.petted >= 2.4) this.start("tummy");
      else this.start(this.next());
    }
  }

  /** Rings around it. The faster it moves, the more there are. */
  private ripple(seconds: number) {
    const fast = Math.hypot(...this.speed.at) + 120 * Math.abs(this.speed.roll[0]) + 90 * Math.abs(this.speed.yaw[0]);
    this.rippled += seconds * (0.45 + Math.min(1.1, fast / 260));
    if (this.rippled < 1) return;
    this.rippled = 0;
    const [x, , z] = this.now.at;
    this.ripples.push({ at: [x, 0, z], from: 230, to: 470 });
  }
}
