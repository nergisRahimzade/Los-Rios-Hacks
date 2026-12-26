"use client";

import { cx } from "@/lib/cx";
import { holdStill, useHeldStill } from "@/lib/river/stillness";

/** Stops everything that floats, here and in the menu. Nothing moves for visitors who ask for less motion. */
export function HoldStill({ className }: { className: string }) {
  const still = useHeldStill();

  return (
    <button
      type="button"
      onClick={() => holdStill(!still)}
      className={cx(
        "hold-still sunlit absolute bottom-3 flex size-11 items-center justify-center gap-2 rounded-full bg-foam text-base text-navy motion-reduce:hidden long-river:h-11 long-river:w-auto long-river:rounded-[0.7rem_1.4rem_1.4rem_0.7rem] long-river:px-4",
        className,
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-current">
        <path d={still ? "M4 2L14 8L4 14Z" : "M3 2H7V14H3ZM9 2H13V14H9Z"} />
      </svg>
      <span className="sr-only long-river:not-sr-only">{still ? "Let the river flow" : "Hold the river still"}</span>
    </button>
  );
}
