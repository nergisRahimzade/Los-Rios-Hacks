import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

type SteppingStoneProps = {
  state: "done" | "current" | "ahead";
  /** Shown until the step is done, which shows a check mark instead. */
  children: ReactNode;
  className?: string;
};

/** One round marker on a progress line. Decorative: say the state in text too. */
export function SteppingStone({ state, children, className }: SteppingStoneProps) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "grid size-11 shrink-0 place-items-center rounded-full border-2 border-night font-display text-lg font-black transition-colors",
        { done: "bg-glint", current: "bg-night text-mist", ahead: "bg-mist" }[state],
        className,
      )}
    >
      {state === "done" ? (
        <svg viewBox="0 0 20 16" className="w-5 fill-none stroke-night stroke-3">
          <path d="M2 8l5 6L18 2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        children
      )}
    </span>
  );
}
