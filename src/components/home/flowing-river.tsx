"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { RiverStrip, type StripLayouts } from "@/lib/river/river-strip";
import { lessMotion, useHeldStill } from "@/lib/river/stillness";

/** A river that fills the box around it. `children` is a still picture of it, which shows until the canvas has drawn. */
export function FlowingRiver({ layouts, children }: { layouts: StripLayouts; children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strip = useRef<RiverStrip>(null);
  const [flowing, setFlowing] = useState(false);
  const held = useHeldStill();

  useEffect(() => {
    const river = new RiverStrip(canvas.current!, layouts, () => setFlowing(true));
    strip.current = river;
    return () => river.destroy();
  }, [layouts]);

  useEffect(() => {
    const motion = lessMotion();
    const update = () => strip.current?.setStill(held || motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, [held]);

  return (
    <>
      <div className={cx("size-full", flowing && "invisible")}>{children}</div>
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </>
  );
}
