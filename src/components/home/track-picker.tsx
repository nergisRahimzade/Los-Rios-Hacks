"use client";

import { useState } from "react";
import { cx } from "@/lib/cx";
import type { Track } from "../../../content/tracks";

/** How far each feather is tilted and nudged. Repeats if there are more tracks. */
const poses = [
  "lg:-rotate-6",
  "lg:translate-y-10 lg:rotate-5",
  "lg:translate-x-6 lg:rotate-4",
  "lg:translate-y-8 lg:-rotate-5",
  "lg:-translate-x-2 lg:-rotate-3",
  "lg:translate-y-10 lg:rotate-6",
];

function FeatherShape({ selected }: { selected: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 280 110"
      preserveAspectRatio="none"
      className="absolute inset-0 -z-10 size-full overflow-visible"
    >
      <path className="fill-none stroke-night stroke-4" strokeLinecap="round" d="M-4 74L40 62" />
      <path
        className={cx(
          "stroke-night stroke-4 transition-colors",
          selected ? "fill-gold" : "fill-mist group-hover:fill-butter",
        )}
        strokeLinejoin="round"
        d="M22 66C40 24 110 2 184 6C232 8 262 26 278 48C262 78 216 104 150 104C126 104 112 98 104 90L94 101C60 98 34 86 22 66Z"
      />
      <path
        className="fill-deep"
        d="M236 17C256 24 270 36 278 48C268 67 246 84 216 94C230 70 238 44 236 17ZM204 8C212 38 206 72 188 101L172 103C188 74 194 38 188 6Z"
      />
    </svg>
  );
}

export function TrackPicker({ tracks }: { tracks: Track[] }) {
  const [shown, setShown] = useState(0);
  // The track someone clicked or tabbed to. Hovering over others only previews them.
  const [chosen, setChosen] = useState<number | null>(null);
  const track = tracks[shown];

  function choose(i: number) {
    setChosen(i);
    setShown(i);
  }

  return (
    <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
      <div className="rounded-3xl border-4 border-gold bg-night px-6 py-7 text-mist sm:px-9 sm:py-9">
        <h2 id="tracks-heading" className="font-display text-4xl font-black text-butter">
          Tracks
        </h2>
        <p className="mt-1">Choose a feather to learn more.</p>
        <div
          id="track-details"
          aria-live="polite"
          className="mt-5 min-h-56 border-t-2 border-mist/30 pt-5 lg:min-h-64"
        >
          <h3 className="font-display text-3xl font-black">{track.name}</h3>
          <p className="mt-3 text-xl leading-relaxed">{track.description}</p>
          <p className="mt-4 w-fit rounded-full bg-gold px-4 py-1 font-semibold text-night">
            {track.prize}
          </p>
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-6 lg:gap-x-8 lg:gap-y-9 lg:pb-10">
        {tracks.map(({ name }, i) => (
          <li key={name} className="feather-fall">
            <div className={poses[i % poses.length]}>
              <button
                type="button"
                aria-pressed={i === shown}
                aria-controls="track-details"
                onClick={() => choose(i)}
                onFocus={() => choose(i)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setShown(i);
                }}
                onPointerLeave={() => {
                  if (chosen !== null) setShown(chosen);
                }}
                className="feather-sway group relative isolate flex h-20 w-full items-center rounded-full pr-[36%] pl-[18%] sm:pr-[31%] sm:pl-[14%] text-left font-display text-[0.95rem] leading-tight font-black text-night sm:h-28 sm:text-xl"
                style={{ animationDelay: `${i * -1.3}s` }}
              >
                <FeatherShape selected={i === shown} />
                {name}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
