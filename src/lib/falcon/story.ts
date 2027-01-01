import type { Pose } from "./bird";
import { eased, mixed, TURN } from "./ink";

/**
 * The scene counts in windows scrolled: -1 is About filling the window, 0 is Tracks filling it, and `end` is where
 * the page scrolls on. Everything here depends only on that, so scrolling back plays it backwards.
 * Only the wing beat, the ruffling and the world going by run on their own.
 */
export const scenes = {
  /** The falcon shoots past the visitor, from left to right. */
  pass: [-0.9, 0.05],
  /** The view takes off after it, and slows down again once it has caught up. */
  rush: [-0.15, 0.3],
  ease: [1, 1.7],
  /** It comes back into view, and the view closes in on it. */
  chase: [0.08, 1.02],
  zoom: [0.15, 1.05],
  /** The feathers tear off one by one. */
  shed: 1,
  shedGap: 0.085,
  fall: 0.6,
  /** The box with the tracks blows in. */
  box: [1.5, 2],
  end: 3,
} as const;

/** From here on, every feather hangs still and can be picked. */
export const PICKABLE = scenes.shed + 5 * scenes.shedGap + scenes.fall - 0.05;

/** How far through a scene the story is, 0 to 1, at an even pace */
const through = ([from, to]: readonly [number, number], story: number) =>
  Math.max(0, Math.min(1, (story - from) / (to - from)));

export const easeOut = (t: number, power: number) => 1 - (1 - t) ** power;

/** How much of a rush the view is in, 0 to 1 */
export const rushAt = (story: number) => eased(...scenes.rush, story) * (1 - eased(...scenes.ease, story));

/** How fast the world goes by, in units of the scene a second */
export const speedAt = (story: number) => mixed(mixed(260, 620, eased(0.1, 1.1, story)), 5200, rushAt(story));

/** Wing beats a second. Scrolling never changes how fast the wings beat. */
export const beatsAt = (story: number) => mixed(1.75, 2.5, Math.max(rushAt(story), story < 0.1 ? 1 : 0));

export const closeUp = (story: number) => eased(...scenes.zoom, story);

/** What moves by itself: seconds, the wings' place in their beat, and how far the world has gone by */
export type Clock = { time: number; beat: number; travelled: number };

const tailSwing = (beat: number) => 0.05 * Math.sin(TURN * beat - 0.8);

/** The falcon after the view has caught up with it: in from the right, tail first, to where it stays. */
export function chasePose(story: number, { time, beat }: Clock, zoom: number): Pose | null {
  const t = through(scenes.chase, story);
  if (!t) return null;
  const far = (1 - t) ** 2.6;
  const power = mixed(1, 0.68, eased(1.05, 1.75, story));
  return {
    at: [
      840 * far - 34 * Math.sin(Math.PI * eased(0.5, 1, t)),
      -3 + 30 * far * far + 4.5 * power * Math.cos(TURN * beat - 0.5),
      -230 * far,
    ],
    distance: 1000,
    zoom,
    yaw: mixed(-0.34, 0.13, eased(0.1, 1, t)) + 0.05 * Math.sin(time * 0.9 + 1),
    pitch: 0.03 + 0.025 * Math.sin(time * 1.1 + 2),
    roll: 0.4 + 0.16 * far + 0.05 * Math.sin(time * 1.3),
    tail: tailSwing(beat),
    beat,
    power,
    time,
    wind: mixed(1.25, 0.85, eased(1, 1.75, story)),
  };
}

/** The first pass: out of the distance on the left, right past the visitor, and gone on the right */
export function passPose(story: number, { time, beat }: Clock, zoom: number): (Pose & { part: number }) | null {
  const t = through(scenes.pass, story);
  if (t <= 0 || t >= 1) return null;
  const ahead = (part: number) => mixed(-900, 690, Math.min(1, part) ** 1.12);
  const near = (part: number) => mixed(-620, 30, eased(0, 0.62, part));
  return {
    part: t,
    at: [ahead(t), mixed(70, -26, eased(0, 0.7, t)) + 7 * Math.cos(TURN * beat - 0.5), near(t)],
    distance: 430,
    zoom,
    yaw: Math.atan2(near(t + 0.02) - near(t), ahead(t + 0.02) - ahead(t)) * 0.8,
    pitch: mixed(0.1, 0.02, t),
    roll: mixed(0.1, 0.42, eased(0.1, 0.6, t)),
    tail: tailSwing(beat),
    beat,
    power: 1,
    time,
    wind: 1.5,
  };
}

/** How far one feather has fallen, 0 to 1. The first one tears off first. */
export const fallen = (story: number, index: number) => {
  const from = scenes.shed + index * scenes.shedGap;
  return through([from, from + scenes.fall], story);
};

/** Where the box is on its way in: how far off to the left, and how much it leans. It goes a little too far, then settles. */
export function boxAt(story: number) {
  const t = through(scenes.box, story);
  return { away: -1.9 * (t - 1) ** 3 - 0.9 * (t - 1) ** 2, lean: 1 - t };
}
