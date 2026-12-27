import type { HawkPose } from "@/lib/hawk/hawk";

type Turns = Record<"yaw" | "pitch" | "roll" | "phase" | "power", (at: number) => number>;

/** The hawk while it leans from side to side: the head leads each turn, and the tail follows late. */
export function gliding(turns: Turns, at: number): HawkPose {
  const [roll, pitch] = [turns.roll(at), turns.pitch(at)];
  const [lead, lag] = [turns.roll(at + 0.09) - roll, turns.roll(at - 0.09) - roll];
  return {
    phase: turns.phase(at),
    power: turns.power(at),
    open: 0,
    sway: 0,
    time: at,
    wind: 0.6,
    body: { yaw: turns.yaw(at), pitch, roll },
    neck: { yaw: -0.05 - 0.35 * lead, pitch: -0.4 * pitch, roll: -0.35 * roll + 0.3 * lead },
    rear: { yaw: 0.1 * roll + 0.3 * lag, pitch: 0.12 + 0.2 * Math.abs(lag), roll: 0.2 * roll + 0.5 * lag },
    fan: 1,
    legs: 0.2,
  };
}
