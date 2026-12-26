import type { CSSProperties, ReactNode } from "react";
import { CutOutLetters } from "./cut-out-letters";

/**
 * A board with a tab that fits its name. The edge and the face are each cut twice, once for the tab and once for
 * the body, and look like one piece. All the faces show the same sunrise, and `down` is how far down the page the
 * board stands, in units of the picture, so that the sun stays in one place.
 */
export function SunriseBoard({ name, label, note, down, children }: {
  name: string;
  /** What screen readers say instead of the name and the note */
  label?: string;
  note?: string;
  down: number;
  children: ReactNode;
}) {
  return (
    <div className="sunrise-board" style={{ "--down": down } as CSSProperties}>
      {["shadow", "edge", "face"].map((layer) => (
        <div key={layer} aria-hidden="true" className={`board-body board-${layer}`} />
      ))}
      <h3 aria-label={label ?? name} className="font-river">
        {["shadow", "edge", "face"].map((layer) => (
          <span key={layer} aria-hidden="true" className={`board-tab board-${layer}`} />
        ))}
        <span aria-hidden="true" className="cut-out-title">
          <CutOutLetters text={name} />
        </span>
      </h3>
      {note && (
        <p aria-hidden="true" className="board-note">
          {note}
        </p>
      )}
      <svg aria-hidden="true" viewBox="0 0 100 2" preserveAspectRatio="none" className="board-rule">
        <path d="M0 1C1 .2 3 0 8 0H70C84 .3 94 .7 100 1C94 1.3 84 1.8 70 2H8C3 2 1 1.8 0 1Z" />
      </svg>
      {children}
    </div>
  );
}
