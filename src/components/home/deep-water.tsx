"use client";

import { useEffect, useRef, useState } from "react";
import type { DeepStage } from "@/lib/river/deep-stage";
import { lessMotion, useHeldStill } from "@/lib/river/stillness";
import { Still } from "./still";

/** The river below its surface, down to its bed. It fills the box around it. */
export function DeepWater() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<DeepStage>(null);
  const [ready, setReady] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const held = useHeldStill();

  // It loads apart from the page. Until then, still pictures show the same water.
  useEffect(() => {
    let left = false;
    void import("@/lib/river/deep-stage").then(
      ({ DeepStage }) => {
        if (left) return;
        stage.current = new DeepStage(canvas.current!, box.current!, () => setDrawn(true));
        setReady(true);
      },
      () => {
        // The still pictures stay.
      },
    );
    return () => {
      left = true;
      stage.current?.destroy();
      stage.current = null;
      setReady(false);
      setDrawn(false);
    };
  }, []);

  useEffect(() => {
    const motion = lessMotion();
    const update = () => stage.current?.setStill(held || motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, [held, ready]);

  return (
    <div ref={box} className="deep-water" data-drawn={drawn || undefined}>
      <div className="deep-top">
        <Still folder="underwater" name="top" />
      </div>
      <div className="deep-bed">
        <Still folder="underwater" name="bed" />
      </div>
      <canvas ref={canvas} />
      <div className="deep-stones">
        <Still folder="underwater" name="stones" />
      </div>
    </div>
  );
}
