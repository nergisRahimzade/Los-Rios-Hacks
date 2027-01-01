"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import type { FalconStage } from "@/lib/falcon/stage";
import type { Flight } from "@/lib/forest/flight";
import { lessMotion } from "@/lib/river/stillness";
import { FalconStageContext } from "./falcon-stage-context";

/**
 * Goes around Tracks and Get involved. Scrolling from one to the other flies the visitor through a forest, as the
 * falcon sees it. Visitors who ask for less motion just scroll.
 */
export function ForestFlight({ children }: { children: ReactNode }) {
  const sections = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const flight = useRef<Flight>(null);
  const falcon = useRef<FalconStage>(null);

  const meetFalcon = useCallback((stage: FalconStage | null) => {
    falcon.current = stage;
    flight.current?.meet(stage);
  }, []);

  useEffect(() => {
    let left = false;
    const around = sections.current!;
    const motion = lessMotion();
    const land = () => {
      flight.current?.destroy();
      flight.current = null;
    };
    // The forest is a lot of drawing code, so it loads apart from the page.
    const update = async () => {
      if (motion.matches) return land();
      try {
        const { Flight } = await import("@/lib/forest/flight");
        if (left || motion.matches || flight.current) return;
        const track = around.querySelector<HTMLElement>(".falcon-track")!;
        flight.current = new Flight({
          canvas: canvas.current!,
          track,
          view: track.querySelector<HTMLElement>(".falcon-view")!,
          forest: around.querySelector<HTMLElement>(".forest-picture")!,
        });
        flight.current.meet(falcon.current);
      } catch {
        // Without the flight, the sections follow each other like all the others.
        around.toggleAttribute("data-grounded", true);
      }
    };
    void update();
    motion.addEventListener("change", update);
    return () => {
      left = true;
      motion.removeEventListener("change", update);
      land();
    };
  }, []);

  return (
    <FalconStageContext value={meetFalcon}>
      <div ref={sections} className="forest-flight">
        {children}
        <canvas
          ref={canvas}
          hidden
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-20 h-lvh w-full pointer-events-none"
        />
      </div>
    </FalconStageContext>
  );
}
