import type { CSSProperties, ReactNode } from "react";
import { CutOutLetters } from "@/components/home/cut-out-letters";
import { cx } from "@/lib/cx";

export const STAR = "M0-1L.27-.37L.95-.31L.44.14L.59.81L0 .46L-.59.81L-.44.14L-.95-.31L-.27-.37Z";

export function Star() {
  return (
    <svg aria-hidden="true" viewBox="-1 -1 2 2" className="board-star">
      <path d={STAR} />
    </svg>
  );
}

/** The words as pictures, for a heading that says them in its own way. The first `cuts` words start on a scrap of paper. */
export function CutWords({ text, cuts = 1 }: { text: string; cuts?: number }) {
  return (
    <span aria-hidden="true" className="cut-title font-river">
      {text.split(" ").map((word, i) => (
        <span key={i} className="cut-word" data-cut={i < cuts ? (i % 2 ? "cream" : "sun") : undefined}>
          <CutOutLetters text={word} />
        </span>
      ))}
    </span>
  );
}

/** What goes into a heading in the sign's letters */
export function CutTitle({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <CutWords text={text} />
    </>
  );
}

type CutBoardProps = {
  tone?: "navy" | "paper";
  /** How wide its left part is, and how many pixels lower the right part starts */
  tab?: string;
  step?: number;
  className?: string;
  children: ReactNode;
};

/** A crooked board with a gold edge, like the sign on the welcome page. */
export function CutBoard({ tone = "navy", tab = "50%", step = 0, className, children }: CutBoardProps) {
  return (
    <div
      className={cx("cut-board", tone === "navy" && "cut-board-navy", className)}
      style={{ "--tab": tab, "--step": `${step}px` } as CSSProperties}
    >
      <div aria-hidden="true" className="cut-board-back" />
      {children}
    </div>
  );
}
