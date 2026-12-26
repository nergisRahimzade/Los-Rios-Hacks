"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { BeaverStage } from "@/lib/beaver/stage";
import { lessMotion, useHeldStill } from "@/lib/river/stillness";
import { HoldStill } from "./hold-still";

/** A still picture with one file for each arrangement. It loads as the visitor comes near. */
function Still({ name }: { name: string }) {
  return (
    <picture>
      <source media="(max-aspect-ratio: 1/1)" srcSet={`/images/faq-schedule/tall-${name}.webp`} />
      <img src={`/images/faq-schedule/wide-${name}.webp`} alt="" loading="lazy" decoding="async" />
    </picture>
  );
}

/** A picture of the whole bank. When the text needs more room, only its middle stretches, so the beaver's pond keeps its shape. */
function BankPicture({ name }: { name: string }) {
  return ["bank-top", "bank-middle", "bank-bottom"].map((part) => (
    <div key={part} className={part}>
      <Still name={name} />
    </div>
  ));
}

/** Their places in percent, their sizes in units, and when they rise */
const bubbles = [
  [36, 44, 13], [38, 36, 8], [63, 52, 15], [65, 42, 9], [69, 32, 7], [28, 56, 10], [73, 55, 9], [11, 44, 12], [92, 40, 14], [90, 30, 8],
];

/**
 * The river between FAQ and Schedule, with a beaver at its wide end. Opening a question drops a leaf into the
 * river, and the beaver catches it. Below the bushes the river is cut open: there are the beaver's feet, and
 * `below` floats in the deep water.
 */
export function BeaverRiver({ children, below }: { children: ReactNode; below: ReactNode }) {
  const picture = useRef<HTMLDivElement>(null);
  const bank = useRef<HTMLDivElement>(null);
  const river = useRef<HTMLCanvasElement>(null);
  const beaver = useRef<HTMLCanvasElement>(null);
  const underside = useRef<HTMLCanvasElement>(null);
  const stage = useRef<BeaverStage>(null);
  const held = useHeldStill();

  // The beaver is a lot of drawing code, so it loads apart from the page. Until then its still pictures show.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let left = false;
    void import("@/lib/beaver/stage").then(
      ({ BeaverStage }) => {
        if (left) return;
        stage.current = new BeaverStage({
          picture: picture.current!,
          bank: bank.current!,
          river: river.current!,
          beaver: beaver.current!,
          underside: underside.current!,
        });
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
    <div ref={picture} data-held={held || undefined} className="beaver-river">
      <div ref={bank} className="beaver-bank">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[#5f938c]">
          <BankPicture name="land" />
          <canvas ref={river} className="bank-river" />
          <BankPicture name="shore" />
          <div className="beaver">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/faq-schedule/beaver.webp" alt="" loading="lazy" decoding="async" />
            <canvas ref={beaver} />
          </div>
        </div>
        {children}
      </div>
      <div className="river-depths">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-deep-water">
          <Still name="depths" />
          <div className="beaver-underside">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/faq-schedule/underside.webp" alt="" loading="lazy" decoding="async" />
            <canvas ref={underside} />
          </div>
          {bubbles.map(([x, y, size], i) => (
            <span
              key={x}
              className="depths-bubble bubble"
              style={{
                left: `${x}%`,
                top: `${y}%`,
                width: `calc(${2 * size} * var(--unit))`,
                animationDelay: `${i * -1.7}s`,
                animationDuration: `${8 + (i % 4) * 2}s`,
              }}
            />
          ))}
          <div className="river-front">
            <Still name="front" />
          </div>
        </div>
        {below}
      </div>
      <div className="pointer-events-none absolute inset-0">
        <div className="sticky top-[calc(100svh-4rem)] h-16">
          <HoldStill className="pointer-events-auto right-3" />
        </div>
      </div>
    </div>
  );
}
