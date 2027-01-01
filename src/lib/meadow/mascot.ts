import type { Canvas, Point } from "@/lib/river/shapes";
import { drawDrop, drawHeart } from "./pixels";
import type { DrawFrame } from "./sprites";

export const between = (from: number, to: number) => from + Math.random() * (to - from);
export const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** Little things in the air */
type Trifle = { x: number; y: number; age: number } & ({ kind: "drop"; speedX: number; speedY: number } | { kind: "heart"; over: Point });

const DROP_LIFE = 0.8;
const HEART_LIFE = 1.5;

/** What the mascots leave around them */
export class Trifles {
  private list: Trifle[] = [];

  /** `addRing` leaves a ring on the water. */
  constructor(readonly addRing: (x: number, y: number, size: number) => void) {}

  splash(x: number, y: number) {
    this.addRing(x, y, 1);
    this.addRing(x, y, 0.6);
    for (let i = 0; i < 9; i++) {
      this.list.push({ kind: "drop", x: x + between(-26, 26), y, speedX: between(-70, 70), speedY: between(-190, -90), age: 0 });
    }
  }

  /** A heart that rises from `height` above a mascot, and follows it. */
  love(over: Point, height: number) {
    this.list.push({ kind: "heart", x: 0, y: -height, over, age: 0 });
  }

  clear() {
    this.list = [];
  }

  live(seconds: number) {
    for (const trifle of this.list) {
      trifle.age += seconds;
      if (trifle.kind === "heart") {
        trifle.y -= 30 * seconds;
        continue;
      }
      trifle.x += trifle.speedX * seconds;
      trifle.y += trifle.speedY * seconds;
      trifle.speedY += 460 * seconds;
    }
    this.list = this.list.filter(({ kind, age }) => age < (kind === "heart" ? HEART_LIFE : DROP_LIFE));
  }

  draw(c: Canvas) {
    for (const trifle of this.list) {
      if (trifle.kind === "heart") drawHeart(c, trifle.over[0], trifle.over[1] + trifle.y);
      else drawDrop(c, trifle.x, trifle.y);
    }
  }
}

/** One of the four. It lives by its own small set of habits, and moves freely in its part of the picture. */
export abstract class Mascot<Doing extends string> {
  /** Where it stands or floats. The heart above it looks at the same point. */
  readonly spot: Point;
  protected facing: 1 | -1 = -1;
  /** Seconds since it started what it's doing now, and since it appeared */
  protected since = 0;
  protected clock = 0;

  constructor(home: Point, protected doing: Doing) {
    this.spot = [...home];
  }

  protected start(doing: Doing) {
    this.doing = doing;
    this.since = 0;
  }

  protected distanceTo([x, y]: Point) {
    return Math.hypot(x - this.spot[0], y - this.spot[1]);
  }

  protected turnTo(dx: number) {
    if (Math.abs(dx) > 8) this.facing = dx < 0 ? -1 : 1;
  }

  live(seconds: number) {
    this.since += seconds;
    this.clock += seconds;
    this.act(seconds);
  }

  /** Whether a spot of the picture is on its body */
  covers(x: number, y: number) {
    const [left, top, width, height] = this.body;
    return Math.abs(x - this.spot[0] - left) < width / 2 && Math.abs(y - this.spot[1] - top) < height / 2;
  }

  /** The middle of its body from where it stands, and its size */
  protected abstract readonly body: [x: number, y: number, width: number, height: number];
  protected abstract act(seconds: number): void;
  /** Somebody touched it. */
  abstract greet(): void;
  abstract draw(c: Canvas, drawFrame: DrawFrame): void;
}
