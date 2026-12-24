const WIDTH = 1200;
const HEIGHT = 96;
const AMPLITUDE = 7;

/** How far the river rises or falls at a point across the page, from 0 (left) to 1 (right). */
export function riverOffset(across: number) {
  return AMPLITUDE * Math.sin(across * Math.PI * 3);
}

/** Colored currents from the top down, and where each one ends when the water is level. */
const currents = [
  { color: "var(--color-deep)", bottom: 87 },
  { color: "var(--color-river)", bottom: 84 },
  { color: "var(--color-glint)", bottom: 78 },
  { color: "var(--color-coral)", bottom: 74 },
  { color: "var(--color-orange)", bottom: 70 },
  { color: "var(--color-gold)", bottom: 64 },
];

function wave(y: number) {
  const points = Array.from({ length: 61 }, (_, i) => {
    const across = i / 60;
    return `${across * WIDTH} ${(y + riverOffset(across)).toFixed(1)}`;
  });
  return points.join("L");
}

/** The river behind the navbar. Each current is drawn over the one below it. */
export function River() {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 -z-10 size-full"
    >
      {currents.map(({ color, bottom }) => (
        <path key={color} fill={color} d={`M0 0L${wave(bottom)}L${WIDTH} 0Z`} />
      ))}
      <path className="river-glint" d={`M${wave(67)}`} />
      <path className="river-glint river-glint-slow" d={`M${wave(81)}`} />
    </svg>
  );
}
