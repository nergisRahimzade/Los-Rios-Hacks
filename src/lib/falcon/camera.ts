/** A spot, or a direction, on a bird: along it, down, and out of the page toward the viewer */
export type Spot = [x: number, y: number, z: number];

/** Where a spot shows up on the canvas, and how many pixels one unit has there */
export type Seen = [x: number, y: number, scale: number];

export const plus = (a: Spot, b: Spot, times = 1): Spot => [a[0] + b[0] * times, a[1] + b[1] * times, a[2] + b[2] * times];
export const times = (a: Spot, k: number): Spot => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: Spot, b: Spot) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: Spot) => times(a, 1 / (Math.hypot(...a) || 1));
export const between = (a: Spot, b: Spot, t: number) => plus(times(a, 1 - t), b, t);
export const cross = (a: Spot, b: Spot): Spot => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** The spot the falcon turns around */
export const MIDDLE: Spot = [905, 285, 0];
const LIGHT = unit([-0.12, -0.86, 0.5]);

export type View = {
  /** Where the falcon's middle is from the middle of the view */
  at: Spot;
  distance: number;
  /** Pixels in one unit at that distance */
  zoom: number;
  /** Turns, in radians: the nose toward the viewer, the nose up, and the near side down */
  yaw: number;
  pitch: number;
  roll: number;
};

/** Looks at the falcon from one side. */
export class Camera {
  private readonly turns: number[];

  constructor(
    private readonly view: View,
    /** The spot that stays put as the bird turns */
    private readonly middle: Spot = MIDDLE,
  ) {
    const { yaw, pitch, roll } = view;
    this.turns = [yaw, pitch, roll].flatMap((angle) => [Math.cos(angle), Math.sin(angle)]);
  }

  private turn([x, y, z]: Spot): Spot {
    const [cosYaw, sinYaw, cosPitch, sinPitch, cosRoll, sinRoll] = this.turns;
    const down = y * cosRoll + z * sinRoll;
    const out = z * cosRoll - y * sinRoll;
    const ahead = x * cosPitch + down * sinPitch;
    return [ahead * cosYaw - out * sinYaw, down * cosPitch - x * sinPitch, out * cosYaw + ahead * sinYaw];
  }

  private place(spot: Spot) {
    return plus(this.turn(plus(spot, this.middle, -1)), this.view.at);
  }

  see(spot: Spot): Seen {
    const { distance, zoom } = this.view;
    const [x, y, z] = this.place(spot);
    const scale = (distance * zoom) / Math.max(60, distance - z);
    return [x * scale, y * scale, scale];
  }

  /** How far a surface turns toward the viewer: 1 is flat on, and below 0 shows its back. */
  faces(spot: Spot, normal: Spot) {
    const [x, y, z] = this.place(spot);
    return dot(unit([-x, -y, this.view.distance - z]), this.turn(normal));
  }

  /** How much light falls on a surface, -1 to 1 */
  lit(normal: Spot) {
    return dot(this.turn(normal), LIGHT);
  }
}
