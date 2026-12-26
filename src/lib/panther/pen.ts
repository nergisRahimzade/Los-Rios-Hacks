import { brushOutline, fill, inside, spline, type Canvas, type Point } from "@/lib/river/shapes";

export type Bend = (point: Point) => Point;

/** The colors of Sacramento City College, from the darkest maroon to gold */
export const coat = {
  black: "#2c0c1e",
  darkest: "#4a1029",
  dark: "#6b1a32",
  maroon: "#8e2636",
  light: "#ab3c42",
  bright: "#c65a50",
  gold: "#e0ae4a",
  dimGold: "#c08a38",
};

export const mirrored = (points: Point[]) => points.map(([x, y]): Point => [-x, y]);

export const ellipse = (x: number, y: number, rx: number, ry = rx, corners = 28) =>
  Array.from({ length: corners }, (_, i): Point => {
    const angle = (i / corners) * Math.PI * 2;
    return [x + Math.cos(angle) * rx, y + Math.sin(angle) * ry];
  });

/** A closed, smooth outline through the points */
export function rounded(points: Point[], steps = 6) {
  const around = [points[points.length - 1], ...points, points[0], points[1]];
  return spline(around, steps).slice(steps, steps * (points.length + 1)) as Point[];
}

/** Shapes drawn together only join up when they all run the same way around. */
export function clockwise(points: Point[]) {
  const area = points.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = points[(i + 1) % points.length];
    return sum + x * nextY - nextX * y;
  }, 0);
  return area < 0 ? [...points].reverse() : points;
}

/** Starts one path that holds all the outlines. */
export function traceAll(c: Canvas, outlines: Point[][], dx = 0, dy = 0) {
  c.beginPath();
  for (const outline of outlines) {
    outline.forEach(([x, y], i) => (i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy)));
    c.closePath();
  }
}

/** Draws flat shapes. `bend` moves every point first, so painted details turn along with the head. */
export class Pen {
  bend: Bend = (point) => point;

  constructor(readonly c: Canvas) {}

  fill(points: Point[], color: string) {
    fill(this.c, points.map(this.bend), color);
  }

  blob(points: Point[], color: string) {
    this.fill(rounded(points, 8), color);
  }

  brush(points: Point[], width: number, color: string, startTaper?: number, endTaper?: number) {
    this.fill(brushOutline(points, width, startTaper, endTaper), color);
  }

  /** The line of gold light along an edge */
  shine(points: Point[], width = 9, startTaper = 0.45, endTaper = 0.6) {
    this.brush(points, width, coat.gold, startTaper, endTaper);
  }

  stroke(points: Point[], width: number, color: string) {
    traceAll(this.c, [points.map(this.bend)]);
    this.c.lineWidth = width;
    this.c.strokeStyle = color;
    this.c.stroke();
  }

  inside(points: Point[], draw: () => void) {
    inside(this.c, points.map(this.bend), draw);
  }
}
