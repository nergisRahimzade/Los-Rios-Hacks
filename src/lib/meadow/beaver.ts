import type { Canvas, Point } from "@/lib/river/shapes";
import type { Field } from "./layout";
import { between, Mascot, pick, type Trifles } from "./mascot";
import { drawDrop, drawWake } from "./pixels";
import type { DrawFrame } from "./sprites";

/** Seconds until it's under, and the longest it stays there */
const SINKING = 0.75;
const BREATH = 2.6;

/** The rows of its frames that the water hides from here on, and half the width of its ripples */
const waterlines = {
  munch: { row: 68, wake: 46 },
  swim: { row: 60, wake: 62 },
  float: { row: 64, wake: 62 },
  dive: { row: 64, wake: 30 },
};

/** Munches on a leaf, swims, floats on its back, and dives. */
export class Beaver extends Mascot<keyof typeof waterlines> {
  protected readonly body: [number, number, number, number] = [10, -48, 150, 105];
  private readonly homes: Field["homes"]["beaver"];
  private readonly pace: number;
  private readonly speed: Point = [0, 0];
  private path: Point[] = [];
  private restFor = 3;
  private strokes = 0;

  constructor(field: Field, private readonly trifles: Trifles) {
    super(field.homes.beaver.home, "munch");
    this.homes = field.homes.beaver;
    this.pace = field.pace;
  }

  protected act(seconds: number) {
    const { doing, since, spot, pace } = this;
    if (doing === "munch" || doing === "float") {
      if (doing === "float") {
        spot[0] += (Math.sin(since * 0.5) * 9 + 5) * seconds;
        spot[1] += Math.cos(since * 0.6) * 4 * seconds;
      }
      if (since < this.restFor) return;
      this.choosePath();
      this.start("swim");
    } else if (doing === "swim") {
      this.strokes += seconds;
      if (this.strokes > 0.34) {
        this.strokes = 0;
        this.trifles.addRing(spot[0] - this.facing * 54, spot[1] - 2, 0.5);
      }
      if (!this.move(seconds, pace < 1 ? 62 : 92)) return;
      const next = pick(["munch", "float", "dive", "float", "munch"] as const);
      if (next === "dive") this.dive();
      else this.rest(next, between(5, 8));
    } else if (since > SINKING && (this.move(seconds, pace < 1 ? 150 : 230) || since > BREATH)) {
      this.trifles.splash(spot[0], spot[1]);
      this.rest("munch", between(4, 6));
    }
  }

  private rest(how: "munch" | "float", seconds: number) {
    this.restFor = seconds;
    this.start(how);
  }

  private dive() {
    this.trifles.splash(this.spot[0], this.spot[1]);
    this.choosePath();
    this.start("dive");
  }

  /** Somewhere else in the wide water, or now and then up the river */
  private choosePath() {
    const { water, upstream, gate } = this.homes;
    const isUp = upstream.some((place) => this.distanceTo(place) < 70);
    if (!isUp && Math.random() < 0.25) {
      this.path = [gate, pick(upstream)];
      return;
    }
    let goal: Point = [0, 0];
    for (let i = 0; i < 9; i++) {
      goal = [between(water.left, water.right), between(water.top, water.bottom)];
      if (Math.abs(goal[0] - this.spot[0]) > 260 * this.pace) break;
    }
    this.path = isUp ? [gate, goal] : [goal];
  }

  /** Swims along its path. Returns whether it has arrived. */
  private move(seconds: number, top: number) {
    const { spot, speed } = this;
    const [goal] = this.path;
    if (!goal) return true;
    const distance = this.distanceTo(goal);
    if (distance < 5) {
      this.path.shift();
      return !this.path.length;
    }
    const share = Math.min(1, seconds * 3);
    const slower = Math.min(1, distance / 40 + 0.25);
    this.turnTo(goal[0] - spot[0]);
    for (const axis of [0, 1]) {
      speed[axis] += (((goal[axis] - spot[axis]) / distance) * top - speed[axis]) * share;
      spot[axis] += speed[axis] * seconds * slower;
    }
    return false;
  }

  greet() {
    this.trifles.love(this.spot, 150);
    if (this.doing !== "dive") this.dive();
  }

  private get frame() {
    const { doing, since, clock } = this;
    if (doing === "dive") return since < 0.3 ? "dive0" : "dive1";
    if (doing === "swim") return `swim${Math.floor(clock / 0.24) % 2}`;
    if (doing === "float") return `float${Math.floor(clock / 0.55) % 2}${since % 5 < 3.4 ? "-shut" : ""}`;
    // The leaf gets smaller with every bite, and then it takes a new one.
    const meal = since % 4.8;
    if (meal < 0.5 || meal > 4.2) return since % 2.4 < 0.15 ? "munch2-shut" : "munch2";
    const leaf = meal < 2.7 ? 1 : 0;
    return `munch${leaf}${Math.floor(meal / 0.17) % 2 ? "o" : ""}-shut`;
  }

  draw(c: Canvas, drawFrame: DrawFrame) {
    const { spot: [x, y], doing, since, clock, facing } = this;
    if (doing === "dive" && since > SINKING) {
      for (let i = 0; i < 4; i++) {
        const t = (clock * 1.5 + i * 0.27) % 1;
        drawDrop(c, x - facing * i * 13, y - 6 - t * 16, t > 0.6 ? 2 : 4);
      }
      return;
    }
    const { row, wake } = waterlines[doing];
    const bob = Math.sin(clock * 1.7);
    const flat = doing === "swim" || doing === "float";
    drawWake(c, x - (flat ? facing * 18 : 0), y, wake + Math.round(bob * 2));
    drawFrame(c, "beaver", this.frame, x, y + bob * 2.2, facing, row);
  }
}
