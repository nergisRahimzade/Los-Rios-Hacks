import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Brush, Rocks } from "./scenery";

/** Bushes on the banks. The river widens as it comes closer, and so do they. */
const bankPlants = [
  { top: "14%", left: "24%", width: "w-14" },
  { top: "26%", left: "76%", width: "w-16" },
  { top: "43%", left: "17%", width: "w-20" },
  { top: "58%", left: "85%", width: "w-24" },
  { top: "76%", left: "9%", width: "w-28" },
];

/** Stretches to any height, so opening a question never cuts it off. */
function ValleyRiver() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 left-1/2 -z-10 w-80 -translate-x-1/2 max-lg:hidden"
    >
      <svg viewBox="0 0 320 1000" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <path className="fill-reed" d="M112 0C104 260 84 420 74 560C58 760 26 880-20 1000H340C296 880 262 760 246 560C236 420 216 260 208 0Z" />
        <path className="fill-deep" d="M124 0C118 260 100 420 90 560C76 760 46 880 6 1000H314C274 880 244 760 230 560C220 420 202 260 196 0Z" />
        <path className="fill-river" d="M136 0C132 260 118 420 110 560C98 760 74 880 44 1000H276C246 880 222 760 210 560C202 420 188 260 184 0Z" />
        <path className="fill-glint" d="M152 0C150 260 144 420 140 560C134 760 122 880 108 1000H200C190 880 180 760 176 560C174 420 168 260 166 0Z" />
        {[
          "M144 0C140 300 124 600 70 1000",
          "M160 0C160 300 158 600 154 1000",
          "M176 0C180 300 198 600 250 1000",
        ].map((d) => (
          <path key={d} className="river-current" pathLength={100} d={d} />
        ))}
      </svg>
      {bankPlants.map(({ top, left, width }) => (
        <svg
          key={top}
          viewBox="-70 -95 140 100"
          className={cx("absolute -translate-1/2 overflow-visible", width)}
          style={{ top, left }}
        >
          <Brush x={0} y={0} />
        </svg>
      ))}
    </div>
  );
}

function BushRow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 140"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-x-0 -bottom-px -z-10 h-28 w-full sm:h-36"
    >
      {Array.from({ length: 13 }, (_, i) => (
        <Brush key={i} x={i * 120} y={128} scale={i % 3 === 0 ? 1.35 : 1.05} />
      ))}
      <Rocks x={330} y={130} scale={0.7} />
      <Rocks x={890} y={130} scale={0.8} />
      <path className="fill-reed" d="M0 118C240 104 480 128 720 116C980 104 1220 128 1440 114V140H0Z" />
    </svg>
  );
}

/** FAQ and Schedule sit on either side of the river. On small screens they stack. */
export function RiverValley({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="relative isolate overflow-clip bg-night px-5 pb-48 text-butter">
      <ValleyRiver />
      <BushRow />
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 *:pt-16 lg:grid-cols-2 lg:gap-72">
        {left}
        {right}
      </div>
    </div>
  );
}
