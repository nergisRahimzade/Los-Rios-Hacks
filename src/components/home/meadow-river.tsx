"use client";

import { useEffect, useRef, useState } from "react";
import type { MeadowStage } from "@/lib/meadow/stage";
import { lessMotion, useHeldStill } from "@/lib/river/stillness";
import { Still } from "./still";

/**
 * The end of the river: a flower field at sunrise, and the four mascots around the water. The canvases draw what
 * moves, and the rest is pictures. The land has a hole where the water shows.
 */
export function MeadowRiver() {
  const picture = useRef<HTMLDivElement>(null);
  const water = useRef<HTMLCanvasElement>(null);
  const mascots = useRef<HTMLCanvasElement>(null);
  const stage = useRef<MeadowStage>(null);
  const [ready, setReady] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const held = useHeldStill();

  // It loads apart from the page. Until then, a still picture shows the same water.
  useEffect(() => {
    let left = false;
    void import("@/lib/meadow/stage").then(
      ({ MeadowStage }) => {
        if (left) return;
        stage.current = new MeadowStage({
          picture: picture.current!,
          water: water.current!,
          mascots: mascots.current!,
          onDrawn: () => setDrawn(true),
        });
        setReady(true);
      },
      () => {
        // The still picture stays.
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
    <div ref={picture} aria-hidden="true" className="meadow-river" data-drawn={drawn || undefined}>
      <Still folder="meadow" name="water" />
      <div className="meadow-current">
        <Still folder="meadow" name="current" />
      </div>
      <canvas ref={water} />
      <Still folder="meadow" name="land" />
      <canvas ref={mascots} />
    </div>
  );
}
