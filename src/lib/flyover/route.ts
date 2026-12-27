import { clamp01, smooth } from "@/lib/river/shapes";

/** Seconds into the flight when each thing happens. Before 0, the hawk comes down the hero's river. */
export const START = -1.75;
/** Each wing cuts through the water: the hawk's left one, and then its right one. */
export const grazes = [
  [0.42, 0.7],
  [0.98, 1.24],
] as const;
/** The burst toward the bottom right corner, and when nothing of the hawk is left in sight */
export const BURST = 2.03;
export const GONE = 2.3;
/** The camera whips around after it, and finds it far away on its way back. */
export const WHIP = 2.86;
export const FOUND = 3.06;
/** The wing is up, so the shapes and the stats burst out. */
export const HIT = FOUND + 1.12;
export const END = HIT + 0.55;

type Keys = [at: number, value: number][];

/**
 * A smooth line through the keys that never swings past one of them. A line of sizes grows by the same part of
 * itself, the way something looks when it comes closer.
 */
export function curve(keys: Keys, sizes = false) {
  const values = keys.map(([, value]) => (sizes ? Math.log(value) : value));
  const last = keys.length - 1;
  const steep = (i: number) => (values[i + 1] - values[i]) / (keys[i + 1][0] - keys[i][0]);
  const slopes = values.map((_, i) => {
    if (i === 0 || i === last) return 0;
    const [before, after] = [steep(i - 1), steep(i)];
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  return (at: number) => {
    let i = 0;
    while (i < last - 1 && keys[i + 1][0] < at) i++;
    const span = keys[i + 1][0] - keys[i][0];
    const t = clamp01((at - keys[i][0]) / span);
    const [t2, t3] = [t * t, t * t * t];
    const value =
      (2 * t3 - 3 * t2 + 1) * values[i] +
      (t3 - 2 * t2 + t) * span * slopes[i] +
      (3 * t2 - 2 * t3) * values[i + 1] +
      (t3 - t2) * span * slopes[i + 1];
    return sizes ? Math.exp(value) : value;
  };
}

/** How far `at` has come from one moment to the next, 0 to 1, starting and stopping softly */
export const through = (from: number, to: number, at: number) => smooth((at - from) / (to - from));

/** Something that was hit at `from`, and shivers until it is still again */
export const shiver = (at: number, from: number, size: number, speed: number, fade: number) =>
  at < from ? 0 : size * Math.exp((from - at) * fade) * Math.sin((at - from) * speed);

const TURN = Math.PI * 2;

/**
 * Over the water. x and y are parts of a window of 1280 by 720, and the size is in its pixels. The turns are those of
 * the hawk's Attitude: 1.57 of yaw faces the viewer, and roll dips the left wing.
 */
export const low = {
  x: curve([[0, 0.6], [0.16, 0.51], [0.32, 0.4], [0.44, 0.335], [0.58, 0.25], [0.7, 0.215], [0.8, 0.29], [0.92, 0.5], [1, 0.57], [1.24, 0.67], [1.4, 0.57], [1.62, 0.505], [1.9, 0.5], [2.02, 0.505], [2.08, 0.56], [2.14, 0.7], [2.19, 0.98], [2.25, 1.75], [2.3, 3]]),
  y: curve([[0, 0.38], [0.16, 0.44], [0.34, 0.5], [0.46, 0.54], [0.62, 0.56], [0.78, 0.5], [0.92, 0.45], [1.06, 0.5], [1.24, 0.51], [1.4, 0.5], [1.62, 0.47], [1.9, 0.42], [2.02, 0.425], [2.08, 0.52], [2.14, 0.68], [2.19, 0.98], [2.25, 1.7], [2.3, 3]]),
  size: curve([[0, 0.16], [0.16, 0.165], [0.34, 0.21], [0.46, 0.26], [0.62, 0.3], [0.78, 0.36], [0.92, 0.5], [1.06, 0.6], [1.24, 0.62], [1.4, 0.3], [1.62, 0.1], [1.9, 0.082], [2.02, 0.086], [2.08, 0.2], [2.14, 0.55], [2.19, 1.15], [2.25, 1.9], [2.3, 2]], true),
  yaw: curve([[0, 1.9], [0.24, 1.75], [0.5, 1.48], [0.8, 1.6], [1.1, 1.68], [1.4, 1.57], [2.02, 1.57], [2.12, 1.82], [2.3, 1.8]]),
  pitch: curve([[0, -1.25], [0.12, -1.1], [0.32, -0.2], [0.5, -0.1], [0.86, 0.06], [1.2, -0.1], [1.5, -0.05], [1.75, 0.2], [1.95, 0.34], [2.06, -0.3], [2.3, -0.25]]),
  roll: curve([[0, 0.5], [0.14, 0.1], [0.32, 1.1], [0.42, 0.98], [0.6, 0.86], [0.74, 0.72], [0.9, -0.42], [0.98, -0.72], [1.08, -0.62], [1.22, -0.66], [1.34, -0.2], [1.46, 0.1], [1.58, 0], [2.02, 0], [2.14, 0.45], [2.3, 0.6]]),
  power: curve([[0, 0.12], [0.3, 0.43], [0.7, 0.43], [0.82, 0.85], [0.96, 0.43], [1.26, 0.43], [1.42, 1], [2.3, 1]]),
  phase: curve([[0, 0.25], [0.72, 0.25], [0.98, 0.25 + TURN], [1.24, 0.25 + TURN], [1.46, 1.7 * TURN], [1.72, 2.21 * TURN], [1.98, 2.28 * TURN], [2.1, 2.725 * TURN], [2.24, 3.05 * TURN]]),
  /** Height over the water, for the shadow */
  height: curve([[0, 14], [0.2, 7], [0.36, 1.5], [0.42, 0], [0.7, 0], [0.8, 1.4], [0.92, 0.3], [0.98, 0], [1.24, 0], [1.4, 1.6], [1.7, 2.6], [1.95, 4], [2.1, 3]]),
};

/** The camera over the water: how far it looks down, how high it is, and how far it has raced ahead of the hawk */
export const camera = {
  tilt: curve([[0, 1.05], [0.08, 0.9], [0.27, 0.1], [0.36, 0], [0.46, 0.075], [0.6, 0.055], [1.9, 0.055], [2.02, 0.03], [2.2, 0.075], [2.6, 0.05]]),
  height: curve([[0, 20], [0.26, 10.5], [0.44, 6], [1.2, 6], [1.6, 5.5]]),
  travel: curve([[0, 0], [0.4, 8], [1.3, 54], [1.62, 92], [1.86, 97], [2.1, 98], [3.2, 101]]),
};

const early = (keys: Keys, sizes = false) => curve(keys.map(([at, value]) => [START + at, value]), sizes);

/** The turns of the hawk on the hero's river. They lead into the first ones over the water. */
const down = {
  pitch: early([[0, -0.2], [0.5, -0.3], [1.1, -0.25], [1.4, -0.5], [1.75, -1.25]]),
  power: early([[0, 0.9], [1.05, 0.9], [1.4, 0.4], [1.75, 0.12]]),
  phase: early([[0, 0.25 - 3 * TURN], [1.35, 0.25], [1.75, 0.25]]),
};

/**
 * Down the hero's river, in the units of its layout. `size` is the hawk's size on the screen. The camera follows, comes
 * closer and turns, until the river runs down the screen the way it does in the next part. The title is lifted out of
 * its way. `freed` is when the hawk passes each droplet.
 */
export const leaving = {
  wide: {
    ...down,
    x: early([[0, 247], [0.22, 206], [0.42, 196], [0.6, 262], [0.76, 420], [0.92, 660], [1.08, 950], [1.24, 1225], [1.4, 1420], [1.58, 1510], [1.75, 1540]]),
    y: early([[0, 190], [0.22, 250], [0.42, 345], [0.6, 465], [0.76, 552], [0.92, 602], [1.08, 652], [1.24, 712], [1.4, 755], [1.58, 775], [1.75, 782]]),
    size: early([[0, 0.012], [0.22, 0.045], [0.42, 0.085], [0.6, 0.13], [0.76, 0.185], [0.92, 0.24], [1.08, 0.29], [1.24, 0.35], [1.4, 0.35], [1.75, 0.2475]], true),
    yaw: early([[0, 1.5], [0.22, 1.35], [0.42, 1.65], [0.6, 2.1], [0.78, 2.5], [1.2, 2.62], [1.45, 2.4], [1.75, 1.9]]),
    roll: early([[0, 0], [0.25, 0.35], [0.5, 0.75], [0.7, 0.6], [0.95, 0.05], [1.2, -0.35], [1.45, -0.3], [1.75, 0.5]]),
    zoom: early([[0, 1], [0.35, 1.02], [0.8, 1.2], [1.2, 1.7], [1.75, 4.1]], true),
    turn: early([[0, 0], [0.4, 0], [0.75, -0.05], [1, 0.02], [1.75, 1.36]]),
    follow: early([[0, 0], [0.3, 0], [0.9, 0.55], [1.3, 1], [1.75, 1]]),
    lift: early([[0, 0], [0.7, 0], [1.75, 700]]),
    wordsGone: START + 1.5,
    freed: { countdown: START + 0.74, applyBy: START + 0.9, apply: START + 1.2 },
  },
  tall: {
    ...down,
    x: early([[0, 247], [0.22, 206], [0.42, 214], [0.6, 236], [0.76, 312], [0.92, 420], [1.08, 505], [1.24, 550], [1.4, 566], [1.75, 572]]),
    y: early([[0, 190], [0.22, 300], [0.42, 500], [0.6, 720], [0.76, 895], [0.92, 1040], [1.08, 1130], [1.24, 1175], [1.4, 1190], [1.75, 1196]]),
    size: early([[0, 0.012], [0.22, 0.05], [0.42, 0.095], [0.6, 0.145], [0.76, 0.2], [0.92, 0.25], [1.08, 0.285], [1.24, 0.29], [1.4, 0.26], [1.75, 0.2]], true),
    yaw: early([[0, 1.5], [0.22, 1.4], [0.5, 1.6], [0.76, 1.95], [1, 2.15], [1.3, 2.1], [1.75, 1.9]]),
    roll: early([[0, 0], [0.25, 0.2], [0.6, 0.45], [0.85, 0.6], [1.15, 0], [1.4, -0.15], [1.75, 0.5]]),
    zoom: early([[0, 1], [0.35, 1.02], [0.8, 1.15], [1.2, 1.6], [1.75, 3.2]], true),
    turn: early([[0, 0], [0.4, 0], [0.75, -0.04], [1, 0.02], [1.75, 0.79]]),
    follow: early([[0, 0], [0.3, 0], [0.9, 0.55], [1.3, 1], [1.75, 1]]),
    lift: early([[0, 0], [0.7, 0], [1.75, 700]]),
    wordsGone: START + 1.5,
    freed: { countdown: START + 0.86, applyBy: START + 1.02, apply: START + 1.1 },
  },
};

const later = (keys: Keys, sizes = false) => curve(keys.map(([at, value]) => [FOUND + at, value]), sizes);

/**
 * The way back, on the path in Coby's sketches: in at the upper right, a banked dive toward the viewer, low across to
 * the left, and up into the side view. x and y are parts of the stage. Phones show the hawk smaller and higher up.
 */
export const back = {
  yaw: later([[0, 1.4], [0.32, 1.3], [0.6, 1.05], [0.84, 0.72], [1.08, 0.3]]),
  pitch: later([[0, -0.05], [0.32, -0.12], [0.6, -0.32], [0.8, -0.1], [0.96, 0.12], [1.1, 0.05]]),
  roll: later([[0, -0.1], [0.2, 0.1], [0.56, 0.78], [0.7, 0.7], [0.9, 0.18], [1.02, -0.07], [1.16, 0]]),
  power: later([[0, 1], [0.34, 1], [0.5, 0.4], [0.68, 0.42], [0.82, 1]]),
  phase: later([[0, 0.4], [0.42, TURN + 0.35], [0.62, TURN + 0.35], [0.8, TURN + 4], [1, TURN + 4.7]]),
  wide: {
    x: later([[0, 0.965], [0.32, 0.875], [0.6, 0.7], [0.84, 0.505], [1.02, 0.374], [1.2, 0.386]]),
    y: later([[0, 0.33], [0.32, 0.5], [0.6, 0.65], [0.82, 0.69], [1.04, 0.552], [1.2, 0.565]]),
    size: later([[0, 0.019], [0.32, 0.1], [0.6, 0.48], [0.84, 0.71], [1.04, 0.915], [1.2, 0.88]], true),
  },
  tall: {
    x: later([[0, 0.955], [0.32, 0.86], [0.6, 0.64], [0.84, 0.44], [1.02, 0.303], [1.2, 0.315]]),
    y: later([[0, 0.25], [0.32, 0.32], [0.6, 0.41], [0.82, 0.42], [1.04, 0.342], [1.2, 0.35]]),
    size: later([[0, 0.016], [0.32, 0.08], [0.6, 0.29], [0.84, 0.4], [1.04, 0.49], [1.2, 0.47]], true),
  },
};
