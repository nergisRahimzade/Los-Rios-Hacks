import { event } from "../../../content/event";
import { Layer, layers, Still } from "./clearing-layers";
import { ClearingRiver } from "./clearing-river";
import { ClearingVines } from "./clearing-vines";

const HEADING = "About";

/** A sunlit clearing under the river's ledge, with the text on a mossy stone. */
export function About() {
  return (
    <section id="about" aria-labelledby="about-heading" className="clearing">
      <div className="clearing-picture">
        <div aria-hidden="true" className="absolute inset-0">
          <Still name="land" />
        </div>
        <Layer plan={layers.ledge} />
        <ClearingVines />
        <Layer plan={layers.moss} />
        <ClearingRiver name="top" />
        <div className="clearing-stone">
          <div aria-hidden="true" className="absolute inset-0 -z-10">
            <Still name="stone" />
          </div>
          <h2 id="about-heading" aria-label={HEADING} className="cut-out-title font-river">
            {[...HEADING].map((letter, i) => (
              <span key={i} aria-hidden="true">
                {letter}
              </span>
            ))}
          </h2>
          {event.about.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <Layer plan={layers.foot} className="clearing-trees" />
        <Layer plan={layers.left} className="clearing-trees" />
        <Layer plan={layers.right} className="clearing-trees" />
        <ClearingRiver name="bottom" />
        <Layer plan={layers.cornerLeft} className="clearing-trees" />
        <Layer plan={layers.cornerRight} className="clearing-trees" />
      </div>
      {/* The view comes down behind these trees, from the hawk's sky to the ground. */}
      <Layer plan={layers.treetops} />
    </section>
  );
}
