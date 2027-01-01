"use client";

import { clearingRivers } from "@/lib/river/clearing-rivers";
import { Layer, layers, Still } from "./clearing-layers";
import { FlowingRiver } from "./flowing-river";

const plans = { top: layers.riverTop, bottom: layers.riverBottom };

/** A river of the clearing */
export function ClearingRiver({ name }: { name: keyof typeof plans }) {
  const plan = plans[name];

  return (
    <Layer plan={plan}>
      <FlowingRiver layouts={clearingRivers[name]}>
        <Still name={plan.name} />
      </FlowingRiver>
    </Layer>
  );
}
