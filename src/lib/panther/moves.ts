import { mixed } from "@/lib/falcon/ink";
import { clamp01, smooth } from "@/lib/river/shapes";
import type { PantherPose, PawName } from "./panther";

type Reaches = Record<PawName, number>;

/** How it stands at rest: one front paw ahead of the other, and the other way around at its next spot */
export const stances: Reaches[] = [
  { frontLeft: 80, frontRight: -70, backLeft: -60, backRight: 50 },
  { frontLeft: -70, frontRight: 80, backLeft: 50, backRight: -60 },
];

/** A move at one moment: how far down it has come, how far across (0 to 1), and the pose. All in the panther's units. */
export type Moment = Pick<PantherPose, "paws" | "length" | "air"> & { down: number; across: number };

export type Move = {
  /** How far down it ends. Going up, this is negative. */
  far: number;
  from: Reaches;
  to: Reaches;
};

export const standing = (stance: Reaches): Moment => ({
  down: 0,
  across: 0,
  length: 1,
  air: 0,
  paws: eachPaw((name) => ({ reach: stance[name], lift: 0 })),
});

function eachPaw<T>(make: (name: PawName) => T): Record<PawName, T> {
  return {
    frontLeft: make("frontLeft"),
    frontRight: make("frontRight"),
    backLeft: make("backLeft"),
    backRight: make("backRight"),
  };
}

/** A smooth curve through [time, value] marks. It never swings past them. */
function through(marks: [at: number, value: number][], at: number) {
  const last = marks.length - 1;
  const slope = (i: number) => (marks[i + 1][1] - marks[i][1]) / (marks[i + 1][0] - marks[i][0]);
  const tangent = (i: number) => {
    if (i === 0 || i === last) return 0;
    const [before, after] = [slope(i - 1), slope(i)];
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  const next = marks.findIndex(([time], i) => i > 0 && at <= time);
  const i = next < 0 ? last : next;
  const [[start, a], [end, b]] = [marks[i - 1], marks[i]];
  const span = end - start;
  const t = clamp01((at - start) / span);
  const u = 1 - t;
  return a * u * u * (1 + 2 * t) + b * t * t * (3 - 2 * t) + span * (tangent(i - 1) * t * u * u - tangent(i) * t * t * u);
}

/** When each paw leaves the bark and lands again, as parts of the leap, and how high it goes */
const leapPaws: Record<PawName, [leaves: number, lands: number, height: number]> = {
  frontLeft: [0.25, 0.6, 0.7],
  frontRight: [0.27, 0.63, 0.7],
  backLeft: [0.4, 0.75, 0.5],
  backRight: [0.42, 0.78, 0.5],
};

/** As far as its legs reach */
const REACH = { back: -300, ahead: 240 };

/** It gathers with all four paws planted, pushes off with its back legs, stretches out, lands on its front paws, and folds up. */
export function leap(part: number, { far, from, to }: Move): Moment {
  const down = through([[0, 0], [0.24, -46], [0.44, 0.29 * far], [0.62, 0.8 * far], [0.78, far + 34], [1, far]], part);
  return {
    down,
    across: smooth((part - 0.34) / 0.34),
    length: through([[0, 1], [0.22, 0.92], [0.44, 1.27], [0.56, 1.2], [0.76, 0.92], [1, 1]], part),
    air: Math.sin(clamp01((part - 0.36) / 0.32) * Math.PI),
    paws: eachPaw((name) => {
      const [leaves, lands, height] = leapPaws[name];
      const swing = clamp01((part - leaves) / (lands - leaves));
      const onBark = mixed(from[name], far + to[name], through([[0, 0], [0.5, 0.58], [1, 1]], swing));
      return { reach: Math.max(REACH.back, Math.min(REACH.ahead, onBark - down)), lift: Math.sin(swing * Math.PI) * height };
    }),
  };
}

/** When each paw takes its step, as a part of a stride. Opposite legs step together. */
const stepStart: Record<PawName, number> = { frontRight: 0, backLeft: 0.05, frontLeft: 0.5, backRight: 0.55 };

const STRIDE = 290;
export const stridesFor = (far: number) => Math.max(2, Math.round(Math.abs(far) / STRIDE));

/** It climbs back up tail first, at an easy pace. A paw on the bark never slides. */
export function backUp(part: number, { far, from, to }: Move): Moment {
  const strides = stridesFor(far);
  const down = far * (part * 0.7 + 0.3 * smooth(part));
  return {
    down,
    across: smooth(part),
    length: 1,
    air: 0,
    paws: eachPaw((name) => {
      const time = part * (strides + 0.55) - stepStart[name];
      const swing = smooth((time - Math.floor(time)) / 0.5);
      const steps = Math.max(0, Math.min(strides, Math.floor(time) + swing));
      const stepping = time > 0 && time < strides;
      return {
        reach: mixed(from[name], far + to[name], steps / strides) - down,
        lift: stepping ? Math.sin(swing * Math.PI) * (name.startsWith("front") ? 0.7 : 0.5) : 0,
      };
    }),
  };
}
