"use client";

import { useHeldStill } from "@/lib/river/stillness";
import { Layer, Still, vines } from "./clearing-layers";

/** They hang from the ledge and sway, each at its own pace. They hold still along with the rivers. */
export function ClearingVines() {
  const held = useHeldStill();

  return vines.map((plan, i) => (
    <Layer key={plan.name} plan={plan} className="clearing-vine">
      <div
        data-held={held || undefined}
        className="vine-sway size-full"
        style={{ animationDuration: `${5.2 + ((i * 5) % 7) * 0.45}s`, animationDelay: `${-i * 1.7}s` }}
      >
        <Still name={plan.name} wideOnly={!plan.upright} />
      </div>
    </Layer>
  ));
}
