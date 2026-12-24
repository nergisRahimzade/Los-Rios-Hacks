type Point = [x: number, y: number];

const f = (n: number) => n.toFixed(1);

/** A cubic curve through the four control points. */
export function curve([a, b, c, d]: [Point, Point, Point, Point]) {
  return (t: number): Point => {
    const u = 1 - t;
    const mix = (i: 0 | 1) =>
      u ** 3 * a[i] + 3 * u ** 2 * t * b[i] + 3 * u * t ** 2 * c[i] + t ** 3 * d[i];
    return [mix(0), mix(1)];
  };
}

/** The point beside a curve, `distance` away at a right angle to its direction. */
export function beside(at: (t: number) => Point, t: number, distance: number): Point {
  const [x, y] = at(t);
  const [nextX, nextY] = at(t + 0.001);
  const length = Math.hypot(nextX - x, nextY - y);
  return [x - ((nextY - y) / length) * distance, y + ((nextX - x) / length) * distance];
}

export function toPath(points: Point[], close = false) {
  return `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}${close ? "Z" : ""}`;
}

/** Many circles as one path, which keeps halftone dots cheap to draw. */
export function dotsPath(dots: { x: number; y: number; r: number }[]) {
  return dots
    .map(({ x, y, r }) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`)
    .join("");
}
