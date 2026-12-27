"use client";

import { useContext, useEffect, useRef, useState, type FocusEvent, type PointerEvent } from "react";
import type { FalconStage, FeatherSpot } from "@/lib/falcon/stage";
import { cx } from "@/lib/cx";
import { lessMotion } from "@/lib/river/stillness";
import type { Track } from "../../../content/tracks";
import { FalconStageContext } from "./falcon-stage-context";
import { TrackBox } from "./track-box";

/** Fingers need at least this much room, in CSS pixels. */
const FINGER = 44;

/**
 * The falcon shoots past About, the view chases it, and six of its feathers show the tracks. The canvases draw
 * all that, and the box and the buttons over the feathers are real elements.
 */
export function FalconTracks({ tracks }: { tracks: Track[] }) {
  const section = useRef<HTMLElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<FalconStage>(null);
  const lendStage = useContext(FalconStageContext);
  const [spots, setSpots] = useState<FeatherSpot[]>([]);
  const [pickable, setPickable] = useState(false);
  /** Clicking chooses a track, and hovering or focusing only previews one. */
  const [chosen, setChosen] = useState<number | null>(null);
  const [previewed, setPreviewed] = useState<number | null>(null);
  const shown = pickable ? (previewed ?? chosen) : null;

  // The scene is a lot of drawing code, so it loads apart from the page.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let left = false;
    void import("@/lib/falcon/stage").then(({ FalconStage }) => {
      if (left) return;
      stage.current = new FalconStage({
        track: section.current!,
        view: view.current!,
        overlay: overlay.current!,
        screen: screen.current!,
        box: box.current!,
        icons: tracks.map(({ icon }) => icon),
        onLayout: setSpots,
        onPickable: setPickable,
      });
      lendStage(stage.current);
      setReady(true);
    }, () => {
      // Without the scene, the box alone still shows the tracks.
      section.current?.toggleAttribute("data-ready", true);
      setPickable(true);
    });
    return () => {
      left = true;
      lendStage(null);
      stage.current?.destroy();
      stage.current = null;
      setReady(false);
    };
  }, [tracks, lendStage]);

  useEffect(() => {
    const motion = lessMotion();
    const update = () => stage.current?.setStill(motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, [ready]);

  useEffect(() => stage.current?.pick(shown), [shown, ready]);

  const optionProps = (index: number) => ({
    type: "button" as const,
    onClick: () => setChosen(index === chosen ? null : index),
    onPointerEnter: ({ pointerType }: PointerEvent) => pointerType === "mouse" && setPreviewed(index),
    onPointerLeave: () => setPreviewed(null),
    onFocus: ({ currentTarget }: FocusEvent<HTMLElement>) => {
      if (!currentTarget.matches(":focus-visible")) return;
      // The keyboard can get here before the box is open.
      if (!pickable) section.current!.scrollIntoView({ behavior: "instant" });
      setPreviewed(index);
    },
    onBlur: () => setPreviewed(null),
  });

  return (
    <section ref={section} id="tracks" aria-labelledby="tracks-heading" className="falcon-track">
      <div className="falcon-view">
        <canvas ref={view} aria-hidden="true" className="absolute inset-0 size-full" />
        <div ref={screen} className="relative h-svh">
          {spots.slice(0, tracks.length).map(({ x, y, length, width, angle }, i) => (
            // The squares in the box do the same, and those are the ones for keyboards and screen readers.
            <button
              key={tracks[i].name}
              {...optionProps(i)}
              aria-hidden="true"
              tabIndex={-1}
              className={cx("absolute -translate-1/2 cursor-pointer rounded-[50%]", !pickable && "invisible")}
              style={{
                left: x,
                top: y,
                width: Math.max(FINGER, length * 0.86),
                height: Math.max(FINGER, width * 0.8),
                rotate: `${angle}rad`,
              }}
            />
          ))}
          <TrackBox ref={box} tracks={tracks} shown={shown} optionProps={optionProps} />
          <p aria-hidden="true" className="falcon-hint sunlit font-river">
            Keep scrolling
          </p>
        </div>
      </div>
      <div aria-hidden="true" className="falcon-pass">
        <canvas ref={overlay} hidden />
      </div>
    </section>
  );
}
