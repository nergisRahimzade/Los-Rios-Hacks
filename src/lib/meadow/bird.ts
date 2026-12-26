import type { Canvas, Point } from "@/lib/river/shapes";
import type { Field } from "./layout";
import { between, Mascot, pick, type Trifles } from "./mascot";
import type { DrawFrame } from "./sprites";

type Name = "hawk" | "falcon";

/** The hawk soars and somersaults. The falcon is quicker, and climbs to drop with folded wings. */
const habits = {
  hawk: { speed: 150, grip: 1.3, beat: 0.12, reach: 46, flights: 3, landing: 130, heart: 206 },
  falcon: { speed: 215, grip: 2.1, beat: 0.09, reach: 40, flights: 4, landing: 170, heart: 196 },
};

const ROLL = 1.3;

const clamp = (n: number, from: number, to: number) => Math.max(from, Math.min(to, n));

export class Bird extends Mascot<"fly" | "climb" | "dive" | "land" | "perch" | "roll"> {
  protected readonly body: [number, number, number, number] = [0, -90, 144, 165];
  private readonly speed: Point = [0, 0];
  private goal: Point;
  /** Goals it reached since it last rested */
  private flights = 0;
  private restFor = 0;
  private lookFor = 0;
  /** Its height before a somersault */
  private level = 0;
  private readonly sky: Field["homes"]["hawk"]["sky"];
  private readonly perches: Point[];

  constructor(private readonly name: Name, field: Field, private readonly trifles: Trifles) {
    super(field.homes[name].home, "fly");
    ({ sky: this.sky, perches: this.perches } = field.homes[name]);
    this.pace = field.pace;
    this.goal = this.nextGoal(300);
  }

  private readonly pace: number;

  /** Somewhere else in its sky, at least `far` away if there is such a place */
  private nextGoal(far: number): Point {
    const { left, top, right, bottom } = this.sky;
    let goal: Point = [0, 0];
    for (let i = 0; i < 9; i++) {
      goal = [between(left, right), between(top, bottom)];
      if (Math.abs(goal[0] - this.spot[0]) > far * this.pace) break;
    }
    return goal;
  }

  /** Steers toward the goal, so its way is always a curve. Returns how far it is. */
  private steer(seconds: number, top: number, grip: number) {
    const { spot, speed, goal } = this;
    const distance = this.distanceTo(goal) || 1;
    const wanted = Math.min(top, distance * 2.2 + 30);
    const share = 1 - Math.exp(-seconds * grip);
    for (const axis of [0, 1]) {
      speed[axis] += (((goal[axis] - spot[axis]) / distance) * wanted - speed[axis]) * share;
      spot[axis] += speed[axis] * seconds;
    }
    if (Math.abs(speed[0]) > 22) this.turnTo(speed[0]);
    return distance;
  }

  /** The two birds keep out of each other's way. */
  avoid(other: Bird, seconds: number) {
    if (this.doing !== "fly") return;
    const distance = this.distanceTo(other.spot) || 1;
    const room = this.pace < 1 ? 190 : 230;
    if (distance > room) return;
    const push = ((room - distance) / room) * 520 * seconds;
    for (const axis of [0, 1]) this.speed[axis] += ((this.spot[axis] - other.spot[axis]) / distance) * push;
  }

  protected act(seconds: number) {
    const { spot, speed, sky, pace } = this;
    const habit = habits[this.name];
    const middle = (sky.left + sky.right) / 2;

    if (this.doing === "fly") {
      // A soft pull back into its sky, so that it never jumps
      const pull = Math.min(1, seconds * 2.4);
      spot[0] += (clamp(spot[0], sky.left - 30, sky.right + 30) - spot[0]) * pull;
      spot[1] += (clamp(spot[1], sky.top - 20, sky.bottom + 40) - spot[1]) * pull;
      if (this.steer(seconds, habit.speed * pace, habit.grip) > habit.reach) return;
      this.flights++;
      if (this.flights >= habit.flights) {
        this.flights = 0;
        this.goal = pick(this.perches);
        this.start("land");
      } else if (this.name === "falcon" && this.flights === 2) {
        this.goal = [spot[0] > middle ? sky.right - 20 : sky.left + 20, sky.top];
        this.start("climb");
      } else this.goal = this.nextGoal(300);
    } else if (this.doing === "climb") {
      if (this.steer(seconds, 190 * pace, 2.4) > 30) return;
      const way = spot[0] > middle ? -1 : 1;
      const drop = sky.bottom - sky.top + 20;
      this.goal = [clamp(spot[0] + way * drop * 1.35, sky.left, sky.right), sky.bottom + 20];
      [speed[0], speed[1]] = [way * 60, 20];
      this.start("dive");
    } else if (this.doing === "dive") {
      // It pulls up low over the flowers.
      if (this.steer(seconds, pace < 1 ? 330 : 520, 4) > 60 && this.since < 1.6) return;
      this.goal = [clamp(spot[0] + Math.sign(speed[0]) * 300 * pace, sky.left, sky.right), sky.top + 30];
      this.start("fly");
    } else if (this.doing === "land") {
      if (this.steer(seconds, habit.landing * pace, 2.6) > 7) return;
      [spot[0], spot[1]] = this.goal;
      [speed[0], speed[1]] = [0, 0];
      this.restFor = between(4, 7);
      this.lookFor = 1.4;
      this.start("perch");
    } else if (this.doing === "perch") {
      this.lookFor -= seconds;
      if (this.lookFor < 0) {
        this.facing = this.facing === 1 ? -1 : 1;
        this.lookFor = between(0.9, 2.2);
      }
      if (this.since < this.restFor) return;
      this.goal = this.nextGoal(260);
      speed[1] = -90;
      this.start("fly");
    } else {
      const turn = Math.min(1, this.since / ROLL) * Math.PI * 2;
      spot[0] += this.facing * (46 - Math.cos(turn) * 70) * seconds;
      spot[1] = this.level - (1 - Math.cos(turn)) * 34;
      if (this.since < ROLL) return;
      spot[1] = this.level;
      speed[0] = this.facing * 110;
      this.goal = this.nextGoal(200);
      this.start("fly");
    }
  }

  greet() {
    this.trifles.love(this.spot, habits[this.name].heart);
    if (this.name === "hawk") {
      if (this.doing === "roll") return;
      this.level = this.spot[1];
      this.start("roll");
      return;
    }
    const { left, right, top } = this.sky;
    const way = this.spot[0] > (left + right) / 2 ? -1 : 1;
    this.goal = [clamp(this.spot[0] + way * 120 * this.pace, left + 10, right - 10), top - 10];
    this.flights = 2;
    this.start("climb");
  }

  /** The frame, and how far the wing beat lifts it */
  private get look(): [frame: string, lift: number] {
    const { doing, name, clock, since, speed } = this;
    if (doing === "perch") return [since % 2.6 < 0.16 ? "stand-shut" : "stand", 0];
    if (doing === "dive") return ["dive", 0];
    if (doing === "roll") return [`roll${Math.floor(Math.min(0.999, since / ROLL) * 8)}`, 0];

    const rising = speed[1] < -26 || doing === "climb";
    const sinking = speed[1] > 30;
    if (name === "hawk" && doing === "fly" && !rising && (sinking || clock % 3.4 > 1.5) && Math.hypot(...speed) > 50) {
      return [sinking ? "glide-sink" : "glide", 0];
    }
    const beat = name === "falcon" && rising ? 0.075 : habits[name].beat;
    const [wing, lift] = ([["up", 0], ["mid", 3], ["down", 7], ["mid", 3]] as const)[Math.floor(clock / beat) % 4];
    return [rising ? `${wing}-climb` : wing, lift];
  }

  draw(c: Canvas, drawFrame: DrawFrame) {
    const [frame, lift] = this.look;
    drawFrame(c, this.name, frame, this.spot[0], this.spot[1] - lift, this.facing);
  }
}
