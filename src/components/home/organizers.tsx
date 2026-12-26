import { organizers } from "../../../content/organizers";
import { CutOutLetters } from "./cut-out-letters";
import { HoldStill } from "./hold-still";
import { MeadowRiver } from "./meadow-river";
import { OrganizerMenu } from "./organizer-menu";

/** Three rays on each side of the title */
function Rays({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 74 150" className={className}>
      <path d="M2 56L10 44Q46 22 72 6Q50 40 2 56ZM0 69Q38 72 74 75Q38 84 0 84ZM10 106L2 94Q50 110 72 144Q46 128 10 106Z" />
    </svg>
  );
}

/** The end of the river, where the team waits. The site's footer lies in the same water, below the mascots. */
export function Organizers() {
  return (
    <section id="organizers" aria-labelledby="organizers-heading" className="river-end">
      <MeadowRiver />
      <div className="organizers-title">
        <Rays className="-scale-x-100" />
        <h2 id="organizers-heading" aria-label="Meet the Organizers" className="font-river">
          {["Meet the ", "Organizers"].map((words) => (
            <span key={words} className="cut-out-title">
              <CutOutLetters text={words} />
            </span>
          ))}
        </h2>
        <Rays className="" />
      </div>
      {organizers.length > 0 ? <OrganizerMenu organizers={organizers} /> : <p className="organizers-soon">We’ll introduce the team soon.</p>}
      {/* It ends above the footer. */}
      <div className="pointer-events-none absolute inset-0 bottom-[calc(270*var(--unit))] tall:bottom-[calc(420*var(--unit))]">
        <div className="sticky top-[calc(100svh-4rem)] h-16">
          <HoldStill className="pointer-events-auto right-3" />
        </div>
      </div>
    </section>
  );
}
