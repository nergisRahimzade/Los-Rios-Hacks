export type Point = [x: number, y: number];
export type Canvas = CanvasRenderingContext2D;

export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
export const easeOut = (n: number) => 1 - (1 - clamp01(n)) ** 3;
export const smooth = (n: number) => clamp01(n) ** 2 * (3 - 2 * clamp01(n));

/** A smooth curve through all the points, whatever numbers each one holds. */
export function spline(points: number[][], steps: number) {
  const result: number[][] = [];
  const last = points.length - 1;
  for (let i = 0; i < last; i++) {
    const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(last, i + 2)]];
    for (let step = 0; step < steps; step++) {
      const t = step / steps;
      result.push(
        b.map(
          (value, j) =>
            0.5 *
            (2 * value +
              (c[j] - a[j]) * t +
              (2 * a[j] - 5 * value + 4 * c[j] - d[j]) * t ** 2 +
              (3 * value - a[j] - 3 * c[j] + d[j]) * t ** 3),
        ),
      );
    }
  }
  return [...result, [...points[last]]];
}

/** An outline of cubic curves. Each one holds its two control points and its end. */
export function bezier(start: Point, ...curves: [Point, Point, Point][]) {
  const points: Point[] = [];
  let from = start;
  for (const [a, b, to] of curves) {
    for (let i = 0; i < 14; i++) {
      const t = i / 14;
      const u = 1 - t;
      const mix = (k: 0 | 1) =>
        u ** 3 * from[k] + 3 * u ** 2 * t * a[k] + 3 * u * t ** 2 * b[k] + t ** 3 * to[k];
      points.push([mix(0), mix(1)]);
    }
    from = to;
  }
  return points;
}

function trace(c: Canvas, points: Point[]) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

export function fill(c: Canvas, points: Point[], color: string) {
  trace(c, points);
  c.fillStyle = color;
  c.fill();
}

export function fillEllipse(c: Canvas, x: number, y: number, rx: number, ry: number, color: string) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}

/** Runs `draw` with everything outside the shape cut away. */
export function inside(c: Canvas, points: Point[], draw: () => void) {
  c.save();
  trace(c, points);
  c.clip();
  draw();
  c.restore();
}

/** The shape grown by `width` on every side. */
export function fillEdge(c: Canvas, points: Point[], width: number, color: string, dx = 0, dy = 0) {
  c.save();
  c.translate(dx, dy);
  trace(c, points);
  c.lineJoin = "miter";
  c.miterLimit = 7;
  c.lineWidth = width * 2;
  c.strokeStyle = color;
  c.stroke();
  c.fillStyle = color;
  c.fill();
  c.restore();
}

/** The outline of a brush stroke. The tapers are the parts of its length, 0 to 1, that thin out at each end. */
export function brushOutline(points: Point[], width: number, startTaper = 0.35, endTaper = 0.6) {
  const line = spline(points, 10) as Point[];
  const last = line.length - 1;
  const left: Point[] = [];
  const right: Point[] = [];
  line.forEach(([x, y], i) => {
    const t = i / last;
    const [ax, ay] = line[Math.max(0, i - 1)];
    const [bx, by] = line[Math.min(last, i + 1)];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    const half =
      (width / 2) *
      (startTaper ? Math.min(1, t / startTaper) ** 0.7 : 1) *
      (endTaper ? Math.min(1, (1 - t) / endTaper) ** 0.8 : 1);
    const nx = (-(by - ay) / length) * half;
    const ny = ((bx - ax) / length) * half;
    left.push([x + nx, y + ny]);
    right.push([x - nx, y - ny]);
  });
  return [...left, ...right.reverse()];
}

export function brush(c: Canvas, points: Point[], width: number, color: string, startTaper?: number, endTaper?: number) {
  fill(c, brushOutline(points, width, startTaper, endTaper), color);
}
