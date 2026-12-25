"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ComponentProps, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { loadDisplayFont } from "@/lib/river/lettering";
import { LinkStates } from "@/lib/river/link-states";
import { Loop } from "@/lib/river/loop";
import { easeOut } from "@/lib/river/shapes";
import { layOutSlimRiver, SLIM_HEIGHT } from "@/lib/river/slim-river";
import { lessMotion, useHeldStill } from "@/lib/river/stillness";
import { menuLinks } from "./nav-links";

const labels = menuLinks.map(({ label }) => label);
/** Where the links don't fit, Apply stays in reach and the rest waits behind Menu. */
const shortLabels = ["Apply", "Menu"];
/** The least room those two take, in the river's own units */
const MIN_WIDTH = 330;

type Spot = { left: number; top: number; width: number; angle: number };

/** Runs the canvas until the signal aborts. Returns ways to change it. */
function runSlimRiver(
  canvas: HTMLCanvasElement,
  states: LinkStates,
  signal: AbortSignal,
  onLayout: (spots: Record<string, Spot>) => void,
) {
  const context = canvas.getContext("2d")!;
  const background = document.createElement("canvas");
  let words: ReturnType<typeof layOutSlimRiver>["words"] = [];
  let scale = 1;
  let time = 0;
  let still = false;
  let running = false;

  function draw() {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(background, 0, 0);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    for (const word of words) {
      const state = states.get(word.text);
      word.float(time, easeOut(state.rest));
      word.draw(context, state);
    }
  }

  const loop = new Loop((ms) => {
    if (!still) time += ms / 1000;
    const moving = states.step(ms, still);
    draw();
    if (!running) return "none";
    return moving ? "every" : still ? "none" : "some";
  });
  const wake = () => {
    if (words.length > 0 && !signal.aborted) loop.wake();
  };

  function layOut() {
    if (!canvas.clientWidth) return;
    // The river grows with the visitor's own text size, as far as both words still fit.
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const unit = Math.min(rem / 16, canvas.clientWidth / MIN_WIDTH);
    const width = canvas.clientWidth / unit;
    const pixels = Math.min(2, devicePixelRatio);
    scale = pixels * unit;
    canvas.width = background.width = Math.round(canvas.clientWidth * pixels);
    canvas.height = background.height = Math.round(SLIM_HEIGHT * scale);
    canvas.style.height = `${SLIM_HEIGHT * unit}px`;
    const roomy = matchMedia("(min-width: 64rem)").matches;
    const river = layOutSlimRiver(context, width, roomy ? labels : shortLabels);
    words = river.words;
    const still = background.getContext("2d")!;
    still.setTransform(scale, 0, 0, scale, 0, 0);
    river.drawBackground(still);
    draw();
    onLayout(
      Object.fromEntries(
        words.map(({ text, center, width: wordWidth, gap }) => [
          text,
          {
            left: (center.x * unit) / rem,
            top: (center.y * unit) / rem,
            width: ((wordWidth + gap * 0.8) * unit) / rem,
            angle: center.angle,
          },
        ]),
      ),
    );
    wake();
  }

  const resizes = new ResizeObserver(layOut);
  void loadDisplayFont().then(() => {
    if (!signal.aborted) resizes.observe(canvas);
  });
  signal.addEventListener("abort", () => {
    resizes.disconnect();
    loop.stop();
  });

  return {
    wake,
    setStill(value: boolean) {
      still = value;
      wake();
    },
    setRunning(value: boolean) {
      running = value;
      wake();
    },
  };
}

type SlimRiverProps = {
  current?: string;
  /** Whether it's on screen. It saves work while it's away. */
  running: boolean;
  home: ReactNode;
  menuButton: ComponentProps<"button">;
  onFollow: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
};

/** The river's drawing, with the real links lying over the words that float on it. */
export function SlimRiver({ current, running, home, menuButton, onFollow }: SlimRiverProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const river = useRef<ReturnType<typeof runSlimRiver>>(null);
  const [states] = useState(() => new LinkStates());
  const [spots, setSpots] = useState<Record<string, Spot> | null>(null);
  const held = useHeldStill();

  useEffect(() => {
    const page = new AbortController();
    river.current = runSlimRiver(canvas.current!, states, page.signal, setSpots);
    states.listen(() => river.current?.wake(), page.signal);
    for (const link of root.current!.querySelectorAll<HTMLElement>("[data-word]")) {
      states.watch(link.dataset.word!, link, page.signal);
    }
    return () => {
      page.abort();
      river.current = null;
    };
  }, [states]);

  useEffect(() => {
    const motion = lessMotion();
    const update = () => river.current?.setStill(held || motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, [held]);

  useEffect(() => river.current?.setRunning(running), [running]);
  useEffect(() => states.setCurrent(current), [states, current]);

  const place = (label: string): CSSProperties | undefined => {
    const spot = spots?.[label];
    return (
      spot && {
        position: "absolute",
        left: `${spot.left}rem`,
        top: `${spot.top}rem`,
        width: `${spot.width}rem`,
        translate: "-50% -50%",
        rotate: `${spot.angle}rad`,
      }
    );
  };
  const wordClass = cx("river-word", spots && "text-transparent");

  return (
    <div ref={root} className={cx("relative h-20 font-river text-foam", !spots && "bg-deep-water")}>
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-28 w-full" />
      {home}
      <div className={cx(!spots && "flex h-full items-center justify-around pl-36")}>
        <ul className="contents">
          {menuLinks.map(({ href, label }) => (
            <li key={href} className={href === "/apply" ? "contents" : "hidden lg:contents"}>
              <Link
                href={href}
                data-word={label}
                aria-current={current === label ? (href.startsWith("/#") ? "location" : "page") : undefined}
                onClick={(event) => onFollow(event, href)}
                className={wordClass}
                style={place(label)}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <button {...menuButton} type="button" data-word="Menu" className={cx(wordClass, "lg:hidden")} style={place("Menu")}>
          Menu
        </button>
      </div>
    </div>
  );
}
