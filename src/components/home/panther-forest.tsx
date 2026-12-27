"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PantherStage } from "@/lib/panther/stage";
import { forestRiver } from "@/lib/river/forest-river";
import { lessMotion } from "@/lib/river/stillness";
import { FlowingRiver } from "./flowing-river";

/** A still picture with one file for each arrangement. It loads as the visitor comes near. */
function Still({ name }: { name: string }) {
  return (
    <picture>
      <source media="(max-aspect-ratio: 1/1)" srcSet={`/images/get-involved/tall-${name}.webp`} />
      <img src={`/images/get-involved/wide-${name}.webp`} alt="" loading="lazy" decoding="async" className="size-full" />
    </picture>
  );
}

const branches = ["branch-1", "branch-2"];

/**
 * The forest between the falcon's river and the next one, with a panther on its tallest tree. It leaps down to
 * each [data-role] in `children` as that one fades in. The canvas draws the panther, and the rest is pictures.
 */
export function PantherForest({ children }: { children: ReactNode }) {
  const picture = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<PantherStage>(null);

  // The panther is a lot of drawing code, so it loads apart from the page. Until then all the rows just show.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let left = false;
    const forest = picture.current!;
    void import("@/lib/panther/stage").then(
      ({ PantherStage }) => {
        if (left) return;
        stage.current = new PantherStage({
          picture: forest,
          canvas: canvas.current!,
          branches: [...forest.querySelectorAll<HTMLElement>("[data-branch]")],
          rows: [...forest.querySelectorAll<HTMLElement>("[data-role]")],
        });
        setReady(true);
      },
      () => {
        // Without the panther, the rows still say it all.
      },
    );
    return () => {
      left = true;
      stage.current?.destroy();
      stage.current = null;
      forest.removeAttribute("data-ready");
      setReady(false);
    };
  }, []);

  useEffect(() => {
    const motion = lessMotion();
    const update = () => stage.current?.setStill(motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, [ready]);

  return (
    <div ref={picture} className="forest-picture">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <Still name="forest" />
        <div className="forest-river">
          <FlowingRiver layouts={forestRiver}>
            <Still name="river" />
          </FlowingRiver>
        </div>
        <canvas ref={canvas} hidden className="absolute top-0 left-0" />
        {branches.map((name) => (
          <div key={name} data-branch className="forest-branch">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/images/get-involved/${name}.webp`} alt="" loading="lazy" decoding="async" className="size-full" />
          </div>
        ))}
        {/* The flight ends under treetops. Without it, the river bank of Tracks goes on here. */}
        <div className="forest-top forest-bank">
          <Still name="top" />
        </div>
        <div className="forest-top forest-treetops">
          <Still name="treetops" />
        </div>
        <div className="forest-foot">
          <Still name="foot" />
        </div>
      </div>
      {children}
    </div>
  );
}
