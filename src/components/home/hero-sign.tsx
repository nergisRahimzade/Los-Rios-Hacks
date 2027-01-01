import { SignBoard } from "@/components/layout/sign-board";
import { event } from "../../../content/event";

/** The name on its navy board, and the date on the paper below it. */
export function HeroSign() {
  return (
    <>
      <h1 aria-label={event.name} className="river-sign">
        <SignBoard className="block w-full overflow-visible" />
      </h1>
      <p className="river-date">
        <span className="block font-bold">{event.dateLabel}</span>
        <span className="river-school block">{event.school}</span>
      </p>
    </>
  );
}
