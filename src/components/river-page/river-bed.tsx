"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { bank, bed, water } from "@/lib/river/colors";
import { smooth } from "@/lib/river/shapes";
import { lessMotion } from "@/lib/river/stillness";

/*
 * A dry river bed that fills with water, seen from above, for showing how far something has come. In its own units it
 * is WIDTH wide, and runs from left to right or, `upright`, from top to bottom.
 */
type Point = [along: number, across: number];

const WIDTH = 124;
/** Milliseconds that the water takes to reach a new place */
const FLOW_TIME = 900;

const middle = (along: number) => 9 * Math.sin(along * 0.0125 + 0.6) + 4 * Math.sin(along * 0.031);
const wobble = (along: number, phase: number) =>
  0.6 * Math.sin(along * 0.021 + phase) + 0.4 * Math.sin(along * 0.057 + phase * 2.3);

/** The outline of a band that follows the river from before its start. `half` is half its width. */
function band(to: number, half: (along: number) => number, shift = 0, phase = 1): Point[] {
  const from = -40;
  const upper: Point[] = [];
  const lower: Point[] = [];
  for (let i = 0; i <= 120; i++) {
    // Closer together toward the end, where the water is round
    const along = from + (to - from) * (1 - (1 - i / 120) ** 2);
    const reach = half(along);
    upper.push([along, middle(along) + shift - reach * (1 + 0.1 * wobble(along, phase))]);
    lower.push([along, middle(along) + shift + reach * (1 + 0.1 * wobble(along, phase + 2))]);
  }
  return [...upper, ...lower.reverse()];
}

/** The water ends in a round front. */
const rounded = (end: number, half: number) => (along: number) => {
  const left = Math.max(0, end - along) / 46;
  return half * (left >= 1 ? 1 : Math.sqrt(1 - (1 - left) ** 2));
};

/** The current value on its way to a new one */
function useFlowing(target: number) {
  const [value, setValue] = useState(target);
  const latest = useRef(target);

  useEffect(() => {
    const from = latest.current;
    if (from === target) return;
    const start = performance.now();
    const length = lessMotion().matches ? 0 : FLOW_TIME;
    let frame = requestAnimationFrame(function step(now) {
      const done = length ? Math.min(1, Math.max(0, now - start) / length) : 1;
      latest.current = from + (target - from) * smooth(done);
      setValue(latest.current);
      if (done < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return value;
}

type RiverBedProps = {
  /** In the bed's own units, of which WIDTH fit across it */
  length: number;
  /** How far the water has come, from 0 to 1 */
  filled: number;
  upright?: boolean;
  className?: string;
};

export function RiverBed({ length, filled, upright, className }: RiverBedProps) {
  const clip = useId();
  // A full river goes on past the end.
  const front = useFlowing(filled >= 1 ? length + 60 : length * filled);
  const draw = (points: Point[]) =>
    `M${points.map(([along, across]) => (upright ? [across, along] : [along, across]).map((n) => n.toFixed(1)).join(" ")).join("L")}`;
  const dry = (half: number, shift?: number, phase?: number) => `${draw(band(length + 40, () => half, shift, phase))}Z`;
  const wet = (end: number, half: number, shift?: number, phase?: number) =>
    `${draw(band(end, rounded(end, half), shift, phase))}Z`;
  const currentLine = (shift: number) =>
    draw(Array.from({ length: 61 }, (_, i): Point => {
      const along = (length * i) / 60;
      return [along, middle(along) + shift + 4 * wobble(along, shift)];
    }));
  const surface = wet(front, 34);

  return (
    <svg
      aria-hidden="true"
      viewBox={upright ? `${-WIDTH / 2} 0 ${WIDTH} ${length}` : `0 ${-WIDTH / 2} ${length} ${WIDTH}`}
      preserveAspectRatio="none"
      className={className}
    >
      <clipPath id={clip}>
        <path d={surface} />
      </clipPath>
      <path fill={bank.shade} d={dry(47, 0, 5)} />
      <path fill={bank.lit} d={dry(42, 0, 3)} />
      <path fill={bed.floor} d={dry(34)} />
      <path fill={bed.channel} d={dry(15, 4, 4)} />
      <path fill={bed.wet} d={wet(front + 12, 35)} />
      <path fill={water.mid} d={surface} />
      <path fill={water.pale} d={wet(front - 16, 7, -22, 3)} />
      <path fill={water.deep} d={wet(front - 10, 16, 5, 2)} />
      <g clipPath={`url(#${clip})`}>
        {[
          { shift: -21, color: water.foam },
          { shift: 4, color: water.mid },
          { shift: 27, color: water.pale },
        ].map(({ shift, color }, i) => (
          <path
            key={shift}
            className="bed-current"
            stroke={color}
            pathLength={(length / 1000) * 100}
            style={{ animationDelay: `${i * -2.3}s` }}
            d={currentLine(shift)}
          />
        ))}
      </g>
    </svg>
  );
}

/** How far along the bed's length the water is when it has reached stop `at`, a bit past its stone */
export const filledTo = (at: number, stops: number) => (at >= stops - 1 ? 1 : (at + 0.5 + 0.63) / stops);

/** How far something lies from the middle of the bed's box, as a part of the bed's width, to be in the river there */
export const acrossAt = (part: number, length: number) => middle(part * length) / WIDTH;

type StoneProps = {
  /** Its place among the stops, from 0 */
  index: number;
  stops: number;
  length: number;
  /** The length of the upright arrangement, where there is one */
  uprightLength?: number;
  /** Whether the water has reached it, and whether it can be stood on */
  wet: boolean;
  lit: boolean;
  /** Shows a check mark instead of `children`. */
  done: boolean;
  /** What is carved into it, around the middle of its top */
  children: ReactNode;
};

/** A stepping stone in the river. Decorative: say the state in text too. */
export function Stone({ index, stops, length, uprightLength = length, wet, lit, done, children }: StoneProps) {
  const part = (index + 0.5) / stops;
  return (
    <span
      aria-hidden="true"
      className="bed-stone"
      style={{ "--across": acrossAt(part, length), "--across-upright": acrossAt(part, uprightLength) } as CSSProperties}
    >
      <svg viewBox="-34 -31 68 62">
        {wet && (
          <g className="stone-foam">
            <ellipse rx="33" ry="10" cy="19" fill={water.foam} opacity=".75" />
            <path fill="rgb(34 38 92 / .3)" d="M-21 7L-8-16L18-17L31 2L26 23L1 31L-18 22Z" />
          </g>
        )}
        <path className={cx(lit ? "fill-sun-shade" : "fill-[#857f9f]")} d="M-26 2L-13-22L14-23L27-4L22 18L-3 25L-23 17Z" />
        <path className={cx("stone-top", lit ? "fill-sun" : "fill-[#c1b4c4]")} d="M-26 2L-13-22L14-23L27-4L23 8L-2 14L-22 9Z" />
        {done ? <path className="fill-none stroke-navy stroke-5" d="M-10-4L-3 4L11-12" /> : children}
      </svg>
    </span>
  );
}
