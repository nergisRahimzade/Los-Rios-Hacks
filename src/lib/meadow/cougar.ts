import { fillEllipse, type Canvas, type Point } from "@/lib/river/shapes";
import type { Field } from "./layout";
import { between, Mascot, pick, type Trifles } from "./mascot";
import { drawZ } from "./pixels";
import type { DrawFrame } from "./sprites";

/** It leaps twice when somebody touches it. */
const LEAPS = 0.9;

/** Walks around the meadow, sits, looks about, and takes naps. */
export class Cougar extends Mascot<"walk" | "sit" | "stand" | "lie" | "leap"> {
  protected readonly body: [number, number, number, number] = [0, -76, 138, 132];
  private readonly homes: Field["homes"]["cougar"];
  private readonly pace: number;
  private path: Point[] = [];
  private quick = false;
  private restFor = 2;
  /** Steps so far, which choose the frame */
  private steps = 0;
  private leapFrom = 0;
  private leapBy = 0;

  constructor(field: Field, private readonly trifles: Trifles) {
    super(field.homes.cougar.home, "sit");
    this.homes = field.homes.cougar;
    this.pace = field.pace;
  }

  private get onShore() {
    return this.homes.shore.some((place) => this.distanceTo(place) < 40);
  }

  protected act(seconds: number) {
    if (this.doing === "walk") this.walk(seconds);
    else if (this.doing === "leap") {
      if (this.since < LEAPS) this.spot[0] = this.leapFrom + (this.leapBy * this.since) / LEAPS;
      else this.rest("sit", 2.4);
    } else if (this.since > this.restFor) this.setOut();
  }

  private rest(how: "sit" | "stand" | "lie", seconds: number) {
    this.restFor = seconds;
    this.start(how);
  }

  private setOut() {
    const { meadow, shore, gate } = this.homes;
    const wasOnShore = this.onShore;
    const toShore = !wasOnShore && Math.random() < 0.34;
    const goal = pick(toShore ? shore : meadow.filter((place) => this.distanceTo(place) > 60 * this.pace));
    this.path = wasOnShore || toShore ? [gate, goal] : [goal];
    this.quick = Math.random() < 0.2;
    this.start("walk");
  }

  private walk(seconds: number) {
    const { spot } = this;
    const [goal] = this.path;
    const distance = this.distanceTo(goal);
    if (distance < 4) {
      this.path.shift();
      if (this.path.length) return;
      const how = pick(["sit", "sit", "stand", "lie"] as const);
      this.rest(how, how === "lie" ? between(6, 9) : between(3, 6));
      return;
    }
    const step = Math.min(distance, (this.quick ? 150 : 72) * (this.pace < 1 ? 0.8 : 1) * seconds);
    this.turnTo(goal[0] - spot[0]);
    for (const axis of [0, 1]) spot[axis] += ((goal[axis] - spot[axis]) / distance) * step;
    this.steps += step / (this.quick ? 24 : 13);
  }

  greet() {
    this.trifles.love(this.spot, 190);
    const places = [...this.homes.meadow, ...this.homes.shore].map(([x]) => x);
    const [left, right] = [Math.min(...places) + 20, Math.max(...places) - 20];
    this.leapFrom = this.spot[0];
    // There's no room on the shore, so it leaps on the spot there.
    const landing = Math.max(left, Math.min(right, this.leapFrom + this.facing * 60 * this.pace));
    this.leapBy = this.onShore ? 0 : landing - this.leapFrom;
    this.start("leap");
  }

  private get height() {
    return this.doing === "leap" && this.since < LEAPS ? Math.sin(((this.since / (LEAPS / 2)) % 1) * Math.PI) * 36 : 0;
  }

  private get frame() {
    const { doing, since } = this;
    const blinks = since % 3 < 0.15;
    if (doing === "walk") return `walk${Math.floor(this.steps) % 4}`;
    if (doing === "leap") return this.height > 9 ? "leap" : "stand-shut";
    if (doing === "lie") return since < 1 ? "lie" : "lie-shut";
    if (blinks) return `${doing}-shut`;
    const sways = doing === "sit" ? since % 1.6 > 1.1 : since % 1.4 > 0.9;
    return sways ? `${doing}-sway` : doing;
  }

  draw(c: Canvas, drawFrame: DrawFrame) {
    const { spot: [x, y], height, doing, since } = this;
    fillEllipse(c, x, y - 4, (doing === "lie" ? 92 : 74) - height * 0.6, 9, "rgba(44, 58, 108, 0.3)");
    drawFrame(c, "cougar", this.frame, x, y - height, this.facing);
    if (doing !== "lie" || since < 1.6) return;
    for (let i = 0; i < 3; i++) {
      const t = (since * 0.42 + i / 3) % 1;
      drawZ(c, x + this.facing * (30 + t * 26), y - 86 - t * 52, t < 0.2 || t > 0.82 ? 2 : 3);
    }
  }
}
