"use client";

import { useRef, useState, type PointerEvent } from "react";

type Ripple = { id: number; x: number; y: number };

/** At least this far, in pixels, between one ripple and the next. */
const SPACING = 45;

/** The river at the foot of the page. Moving the mouse over it, or tapping it, leaves ripples. */
export function RippleRiver() {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const last = useRef<Ripple>({ id: 0, x: -SPACING, y: -SPACING });

  function addRipple(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const moved = Math.hypot(x - last.current.x, y - last.current.y);
    if (event.type === "pointermove" && moved < SPACING) return;

    const ripple = { id: last.current.id + 1, x, y };
    last.current = ripple;
    setRipples((current) => [...current.slice(-11), ripple]);
  }

  return (
    <div
      aria-hidden="true"
      onPointerMove={addRipple}
      onPointerDown={addRipple}
      className="absolute inset-x-0 bottom-0 h-44 overflow-hidden bg-river sm:h-56"
    >
      <svg viewBox="0 0 1440 220" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <path className="fill-glint opacity-40" d="M0 40C260 16 520 74 820 46C1080 22 1260 60 1440 36V76C1240 98 1080 60 820 84C520 112 260 54 0 78Z" />
        <path className="fill-deep opacity-50" d="M0 150C300 126 600 180 900 152C1140 130 1300 156 1440 142V220H0Z" />
        {[60, 108, 172].map((y, i) => (
          <path
            key={y}
            className="river-current"
            pathLength={100}
            d={`M0 ${y}C400 ${y - 22} 900 ${y + 24} 1440 ${y - 8}`}
            style={{ animationDuration: `${12 + i * 4}s` }}
          />
        ))}
      </svg>
      {ripples.map(({ id, x, y }) => (
        <span
          key={id}
          className="ripple absolute h-16 w-28 -translate-1/2 rounded-[50%] border-3 border-mist"
          style={{ left: x, top: y }}
          onAnimationEnd={() => setRipples((current) => current.filter((r) => r.id !== id))}
        />
      ))}
    </div>
  );
}
