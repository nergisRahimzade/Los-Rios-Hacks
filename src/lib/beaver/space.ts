import type { Point } from "@/lib/river/shapes";

/** Right, up and toward the visitor */
export type Vec = [x: number, y: number, z: number];

/** A place and a direction in space. Its columns say where right, up and front point. */
export type Frame = { at: Vec; right: Vec; up: Vec; front: Vec };

export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const add = (a: Vec, b: Vec, times = 1): Vec => [a[0] + b[0] * times, a[1] + b[1] * times, a[2] + b[2] * times];
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = (a: Vec): Vec => {
  const length = Math.hypot(...a) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};
export const mix = (a: Vec, b: Vec, t: number): Vec => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** A direction of the frame, in space */
export const toward = ({ right, up, front }: Frame, [x, y, z]: Vec): Vec => [
  right[0] * x + up[0] * y + front[0] * z,
  right[1] * x + up[1] * y + front[1] * z,
  right[2] * x + up[2] * y + front[2] * z,
];
/** A place in the frame, in space */
export const place = (frame: Frame, point: Vec) => add(toward(frame, point), frame.at);
/** A direction in space, as the frame sees it */
export const within = ({ right, up, front }: Frame, v: Vec): Vec => [dot(right, v), dot(up, v), dot(front, v)];

/** Turns around the frame's own axes: first `yaw` to its left, then `pitch` backward, then `roll` around its spine. */
export function turned(frame: Frame, at: Vec, yaw = 0, pitch = 0, roll = 0, lean = 0): Frame {
  const spin = ([x, y, z]: Vec): Vec => {
    [x, z] = [x * Math.cos(roll) + z * Math.sin(roll), z * Math.cos(roll) - x * Math.sin(roll)];
    [y, z] = [y * Math.cos(pitch) + z * Math.sin(pitch), z * Math.cos(pitch) - y * Math.sin(pitch)];
    [x, y] = [x * Math.cos(lean) - y * Math.sin(lean), y * Math.cos(lean) + x * Math.sin(lean)];
    [x, z] = [x * Math.cos(yaw) + z * Math.sin(yaw), z * Math.cos(yaw) - x * Math.sin(yaw)];
    return [x, y, z];
  };
  return {
    at: place(frame, at),
    right: toward(frame, spin([1, 0, 0])),
    up: toward(frame, spin([0, 1, 0])),
    front: toward(frame, spin([0, 0, 1])),
  };
}

export const upright: Frame = { at: [0, 0, 0], right: [1, 0, 0], up: [0, 1, 0], front: [0, 0, 1] };

/** The visitor looks down at the water a little. */
const DOWN = 0.36;
const COS = Math.cos(DOWN);
/** How flat a circle on the water looks */
export const SIN = Math.sin(DOWN);
export const eye: Vec = [0, SIN, COS];
/** Low sun from the upper right, as everywhere in the valley */
export const sun: Vec = unit([0.55, 0.72, 0.5]);

/** Where the visitor sees a place */
export const seen = ([x, y, z]: Vec): Point => [x, z * SIN - y * COS];
