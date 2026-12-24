import { beside, curve, dotsPath, toPath } from "@/lib/geometry";
import { Brush, Rocks, Tree } from "./scenery";

const WIDTH = 1440;
const HEIGHT = 810;

/** The river starts under the bridge, where the sun comes up. */
const SOURCE = { x: 250, y: 262 };

const riverAt = curve([
  [SOURCE.x, SOURCE.y],
  [60, 560],
  [860, 420],
  [1560, 760],
]);
const riverWidth = (t: number) => 20 + 330 * t ** 1.3;

/** A point on the river: `t` runs downstream, `across` runs from the far bank (0) to the near bank (1). */
function onRiver(t: number, across: number) {
  const width = riverWidth(t);
  const ripple = Math.sin(t * 10 + across * 5) * width * 0.02;
  return beside(riverAt, t, (across - 0.5) * width + ripple);
}

const STEPS = 60;
const streamline = (across: number) =>
  Array.from({ length: STEPS + 1 }, (_, i) => onRiver(i / STEPS, across));

/** Colored currents from the far bank to the near bank, with where each one ends. */
const currents = [
  { color: "fill-mist", end: 0.03 },
  { color: "fill-rose", end: 0.12 },
  { color: "fill-coral", end: 0.21 },
  { color: "fill-orange", end: 0.3 },
  { color: "fill-gold", end: 0.38 },
  { color: "fill-butter", end: 0.44 },
  { color: "fill-glint", end: 0.57 },
  { color: "fill-river", end: 0.78 },
  { color: "fill-deep", end: 0.97 },
  { color: "fill-night", end: 1 },
].map((current, i, all) => ({
  color: current.color,
  path: toPath(
    [...streamline(all[i - 1]?.end ?? 0), ...streamline(current.end).reverse()],
    true,
  ),
}));

/** Lines of light that travel downstream. */
const glints = [0.08, 0.26, 0.41, 0.52, 0.66, 0.74, 0.88].map((across, i) => ({
  path: toPath(streamline(across)),
  duration: `${9 + ((i * 5) % 7)}s`,
}));

const sky = [
  { color: "fill-dusk", radius: 1010 },
  { color: "fill-lilac", radius: 800 },
  { color: "fill-rose", radius: 630 },
  { color: "fill-coral", radius: 480 },
  { color: "fill-orange", radius: 350 },
  { color: "fill-gold", radius: 230 },
];

/** Dots shrink with distance from the edge of the lilac band, as on a printed comic. */
function skyDots() {
  const dots = [];
  for (let row = 0; row * 15 < SOURCE.y + 60; row++) {
    for (let x = (row % 2) * 7.5; x < WIDTH; x += 15) {
      const y = row * 15;
      const distance = Math.hypot(x - SOURCE.x, (y - SOURCE.y) / 0.62);
      const r = 6 * (1 - Math.abs(distance - 850) / 230);
      if (r > 0.8) dots.push({ x, y, r });
    }
  }
  return dotsPath(dots);
}

function waterDots() {
  const dots = [];
  for (let i = 12; i < 104; i++) {
    const t = i / 104;
    for (let row = 0; row < 7; row++) {
      const r = riverWidth(t) * 0.0105 * (1 - row / 7.5);
      const [x, y] = onRiver(t, 0.585 + row * 0.026);
      if (r > 0.7) dots.push({ x, y, r });
    }
  }
  return dotsPath(dots);
}

/** Sacramento's Tower Bridge, seen from the road. */
function Bridge() {
  return (
    <g transform={`translate(${SOURCE.x} ${SOURCE.y + 6})`}>
      <path
        className="fill-none stroke-night stroke-4"
        d="M-130 0C-84-20-46-70-24-124M130 0C84-20 46-70 24-124"
      />
      <path
        className="stroke-night stroke-2"
        d="M-100 0V-14M-76 0V-32M-54 0V-60M100 0V-14M76 0V-32M54 0V-60"
      />
      <path className="fill-night" d="M-150-6H150V6H-150Z" />
      <path className="fill-butter" d="M-34 6V-128H-18V6ZM18 6V-128H34V6Z" />
      <path className="fill-butter" d="M-24-124H24V-108H-24ZM-24-88H24V-76H-24ZM-24-58H24V-48H-24Z" />
      <path className="fill-orange" d="M-22 6V-128H-18V6ZM30 6V-128H34V6Z" />
      <path className="fill-night" d="M-37-134H-15V-126H-37ZM15-134H37V-126H15Z" />
    </g>
  );
}

export function RiverScene() {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMinYMax slice"
      className="absolute inset-0 -z-10 size-full"
    >
      {sky.map(({ color, radius }) => (
        <ellipse
          key={color}
          className={color}
          cx={SOURCE.x}
          cy={SOURCE.y}
          rx={radius}
          ry={radius * 0.62}
        />
      ))}
      <path className="fill-lilac" d={skyDots()} />
      <circle className="fill-mist" cx={SOURCE.x} cy={SOURCE.y - 30} r={92} />

      <path
        className="fill-deep"
        d="M0 214C90 190 150 236 250 246C420 262 520 214 690 220C860 226 960 186 1120 196C1260 204 1340 172 1440 180V810H0Z"
      />
      <Bridge />
      <path
        className="fill-reed"
        d="M0 262C80 252 160 262 250 266C460 274 640 262 820 270C1040 280 1240 250 1440 262V810H0Z"
      />
      <path
        className="fill-moss"
        d="M0 318C100 290 180 276 250 270C480 292 700 300 900 318C1120 336 1300 330 1440 346V810H0Z"
      />

      {currents.map(({ color, path }) => (
        <path key={color} className={color} d={path} />
      ))}
      <path className="fill-glint" d={waterDots()} />
      {glints.map(({ path, duration }) => (
        <path
          key={path}
          className="river-current"
          pathLength={100}
          d={path}
          style={{ animationDuration: duration }}
        />
      ))}

      <Tree x={420} y={318} scale={0.5} />
      <Tree x={500} y={334} scale={0.72} />
      <Tree x={40} y={372} scale={1} />
      <Tree x={1390} y={400} scale={1.15} />
      <Tree x={1290} y={376} scale={0.8} />
      <Brush x={610} y={352} scale={0.6} />
      <Brush x={60} y={430} scale={0.8} />
      <Rocks x={760} y={372} scale={0.45} />
      <Brush x={1180} y={420} scale={0.7} />
      <Rocks x={520} y={742} scale={0.8} />
      <Brush x={640} y={800} scale={1.3} />
      <Brush x={40} y={806} scale={1.4} />
    </svg>
  );
}
