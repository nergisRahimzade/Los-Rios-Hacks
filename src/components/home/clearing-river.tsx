"use client";

import { useEffect, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import type { StripName } from "@/lib/river/clearing-rivers";
import { RiverStrip } from "@/lib/river/river-strip";
import { lessMotion, useHeldStill } from "@/lib/river/stillness";
import { Layer, layers, Still } from "./clearing-layers";

const plans = { top: layers.riverTop, bottom: layers.riverBottom };

/** A river of the clearing. A still picture of it shows until the canvas has drawn. */
export function ClearingRiver({ name }: { name: StripName }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strip = useRef<RiverStrip>(null);
  const [flowing, setFlowing] = useState(false);
  const held = useHeldStill();
  const plan = plans[name];

  useEffect(() => {
    const river = new RiverStrip(canvas.current!, name, () => setFlowing(true));
    strip.current = river;
    return () => river.destroy();
  }, [name]);

  useEffect(() => {
    const motion = lessMotion();
    const update = () => strip.current?.setStill(held || motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, [held]);

  return (
    <Layer plan={plan}>
      <div className={cx("size-full", flowing && "invisible")}>
        <Still name={plan.name} />
      </div>
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </Layer>
  );
}
