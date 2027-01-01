import { Camera, plus, type Seen, type Spot } from "@/lib/falcon/camera";
import { eased } from "@/lib/falcon/ink";
import type { Canvas } from "@/lib/river/shapes";

/** Turns in radians: the nose away from the side view and toward the viewer, the nose up, and the near side down */
export type Turn = { yaw: number; pitch: number; roll: number };

/** How the whole hawk is turned, and how its neck and its tail bend away from that */
export type Attitude = { body: Turn; neck: Turn; rear: Turn };

/** The spot the hawk turns around, in the pixels of the sketch */
export const BREAST: Spot = [640, 560, 0];
const NAPE: Spot = [570, 520, 0];
const RUMP: Spot = [1060, 560, 0];

function bent(spot: Spot, middle: Spot, { yaw, pitch, roll }: Turn, part: number): Spot {
  const [x, y, z] = plus(spot, middle, -1);
  const [cy, sy] = [Math.cos(yaw * part), Math.sin(yaw * part)];
  const [cp, sp] = [Math.cos(pitch * part), Math.sin(pitch * part)];
  const [cr, sr] = [Math.cos(roll * part), Math.sin(roll * part)];
  const [down, out] = [y * cr + z * sr, z * cr - y * sr];
  const [ahead, low] = [x * cp - down * sp, down * cp + x * sp];
  return plus([ahead * cy + out * sy, low, out * cy - ahead * sy], middle);
}

/** Sees every part of the hawk through the same bends, so the neck and the tail never come loose. */
export class Frame {
  private readonly camera: Camera;

  constructor(
    readonly c: Canvas,
    private readonly attitude: Attitude,
  ) {
    const { yaw, pitch, roll } = attitude.body;
    this.camera = new Camera({ at: [0, 0, 0], distance: 3400, zoom: 1, yaw: -yaw, pitch: -pitch, roll }, BREAST);
  }

  see(spot: Spot): Seen {
    const { neck, rear } = this.attitude;
    if (spot[0] < NAPE[0]) return this.camera.see(bent(spot, NAPE, neck, eased(NAPE[0], NAPE[0] - 230, spot[0])));
    if (spot[0] > RUMP[0]) return this.camera.see(bent(spot, RUMP, rear, eased(RUMP[0], RUMP[0] + 360, spot[0])));
    return this.camera.see(spot);
  }

  /** Sees a spot that the neck and the tail don't move */
  seeWing(spot: Spot) {
    return this.camera.see(spot);
  }

  /** Whether the viewer looks at this side of a flat part */
  shows(spot: Spot, normal: Spot) {
    return this.camera.faces(spot, normal) > 0;
  }

  lit(normal: Spot) {
    return this.camera.lit(normal);
  }

  /** Fills shapes of one color as one. `seam` closes the thin gaps between shapes that only touch. */
  fill(shapes: number[][][], color: string, seam = 1.5) {
    if (!shapes.length) return;
    const { c } = this;
    this.trace(shapes);
    c.fillStyle = c.strokeStyle = color;
    c.fill();
    if (!seam) return;
    c.lineWidth = seam;
    c.stroke();
  }

  private trace(shapes: number[][][]) {
    const { c } = this;
    c.beginPath();
    for (const shape of shapes) {
      // All of them go around the same way, or overlaps would cut holes.
      const points = area(shape) < 0 ? [...shape].reverse() : shape;
      points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
    }
  }
}

/** Above 0 when the points go around clockwise */
export function area(points: number[][]) {
  let sum = 0;
  points.forEach(([x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length];
    sum += x * ny - nx * y;
  });
  return sum / 2;
}
