import { tracks } from "../../../content/tracks";
import { TrackPicker } from "./track-picker";

/** A tapered streak, like something seen from a fast flight. */
function smear(x: number, y: number, length: number, thickness: number) {
  const half = thickness / 2;
  return `M${x} ${y}C${x + length * 0.2} ${y - half} ${x + length * 0.6} ${y - half} ${x + length} ${y}C${x + length * 0.6} ${y + half} ${x + length * 0.2} ${y + half} ${x} ${y}Z`;
}

const canopy = [
  { color: "fill-reed", streaks: [[-80, 30, 620, 90], [420, 14, 760, 80], [1000, 34, 560, 96]] },
  { color: "fill-moss", streaks: [[60, 78, 520, 46], [620, 84, 480, 40], [1080, 92, 460, 44]] },
  { color: "fill-bark", streaks: [[-40, 122, 340, 16], [420, 112, 300, 14], [800, 130, 380, 18], [1240, 120, 280, 14]] },
];

const rocks = [
  [-60, 664, 380, 34],
  [380, 676, 260, 26],
  [720, 660, 420, 36],
  [1180, 674, 330, 30],
];

const water = [700, 722, 748, 776, 796];

/** Trees, rocks and river blurred by speed, for the falcon's flyby. */
function Flyby() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 810"
      preserveAspectRatio="none"
      className="absolute inset-0 -z-10 size-full"
    >
      {canopy.map(({ color, streaks }) =>
        streaks.map(([x, y, length, thickness]) => (
          <path key={`${x}-${y}`} className={color} d={smear(x, y, length, thickness)} />
        )),
      )}
      <path className="fill-river" d="M0 690C360 672 760 706 1440 680V810H0Z" />
      <path className="fill-deep" d="M0 762C400 744 900 782 1440 754V810H0Z" />
      {rocks.map(([x, y, length, thickness]) => (
        <path key={x} className="fill-stone" d={smear(x, y, length, thickness)} />
      ))}
      {water.map((y, i) => (
        <path
          key={y}
          className="river-current"
          pathLength={100}
          d={`M0 ${y}C400 ${y - 14} 900 ${y + 18} 1440 ${y - 8}`}
          style={{ animationDuration: `${3 + (i % 3)}s` }}
        />
      ))}
    </svg>
  );
}

export function Tracks() {
  return (
    <section
      id="tracks"
      aria-labelledby="tracks-heading"
      className="relative isolate overflow-hidden bg-glint px-5 pt-24 pb-32 sm:pt-36 sm:pb-44"
    >
      <Flyby />
      <div className="mx-auto max-w-6xl">
        <TrackPicker tracks={tracks} />
      </div>
    </section>
  );
}
