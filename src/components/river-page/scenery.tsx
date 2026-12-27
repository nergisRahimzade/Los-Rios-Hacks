"use client";

import { FlowingRiver } from "@/components/home/flowing-river";
import { Still } from "@/components/home/still";
import { dawnWater, shoreWater, valleyFootRiver, valleyRiver } from "@/lib/river/dawn-rivers";
import { forestRiver } from "@/lib/river/forest-river";

const FOLDER = "dawn";

/** A picture that only tall windows have. Its place is hidden in the others, so they don't load it. */
function TallStill({ name }: { name: string }) {
  return (
    <picture>
      <img src={`/images/${FOLDER}/tall-${name}.webp`} alt="" loading="lazy" decoding="async" />
    </picture>
  );
}

/** The hacker portal and the sign-in screens: a sunrise over flower fields and a river */
export function Dawn() {
  return (
    <div aria-hidden="true" className="scenery">
      <div className="dawn-water">
        <FlowingRiver layouts={dawnWater}>
          <Still folder={FOLDER} name="dawn-water" />
        </FlowingRiver>
      </div>
      <div className="dawn-land">
        <Still folder={FOLDER} name="dawn" first />
      </div>
    </div>
  );
}

/** A flower field of any length that ends at the shore, below a ledge or below the sunrise */
export function FlowerField({ sunrise }: { sunrise?: boolean }) {
  return (
    <div aria-hidden="true" className="scenery flower-field">
      {sunrise ? (
        <div className="field-horizon">
          <Still folder={FOLDER} name="horizon" first />
        </div>
      ) : (
        <div className="field-edge">
          <Still folder={FOLDER} name="field-edge" />
        </div>
      )}
      <div className="field-water">
        <FlowingRiver layouts={shoreWater}>
          <Still folder={FOLDER} name="shore-water" />
        </FlowingRiver>
      </div>
      <div className="field-shore">
        <Still folder={FOLDER} name="shore" />
      </div>
    </div>
  );
}

/** Behind the sign of the Sponsor us page */
export function Valley() {
  return (
    <div aria-hidden="true" className="scenery">
      <div className="valley-river">
        <FlowingRiver layouts={valleyRiver}>
          <Still folder={FOLDER} name="valley-water" first />
        </FlowingRiver>
      </div>
      <div className="valley-land">
        <Still folder={FOLDER} name="valley" first />
      </div>
      <div className="valley-foot">
        <div className="valley-foot-river">
          <FlowingRiver layouts={valleyFootRiver}>
            <TallStill name="valley-foot-water" />
          </FlowingRiver>
        </div>
        <div>
          <TallStill name="valley-foot" />
        </div>
      </div>
    </div>
  );
}

/** The light below the valley's ledge */
export function Grove() {
  return (
    <div aria-hidden="true" className="scenery">
      <div className="grove-glow">
        <Still folder={FOLDER} name="glow" />
      </div>
      <div className="grove-trunks">
        <Still folder={FOLDER} name="trunks" />
      </div>
      <div className="grove-floor">
        <Still folder={FOLDER} name="floor" />
      </div>
      <div className="grove-ledge">
        <Still folder={FOLDER} name="under" />
      </div>
    </div>
  );
}

/** The river from Get involved, which the Sponsor us page comes across again */
export function Crossing() {
  return (
    <div aria-hidden="true" className="scenery">
      <div className="crossing-river">
        <FlowingRiver layouts={forestRiver}>
          <Still folder="get-involved" name="river" />
        </FlowingRiver>
      </div>
    </div>
  );
}
