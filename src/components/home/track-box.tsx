import type { ComponentProps, Ref } from "react";
import { cx } from "@/lib/cx";
import { icons, iconOf, ICON_STROKE } from "@/lib/falcon/icons";
import { Dice, plumage } from "@/lib/falcon/ink";
import type { Track } from "../../../content/tracks";
import { CutOutLetters } from "./cut-out-letters";

const HEADING = "Tracks";

/** The falcon's feathers that stick out on both sides of the box, in the units of its picture: 424 by 456 */
const fringe = (() => {
  const { black, soft, blue, deep, light } = plumage;
  const colors = [[black, soft], [blue, deep], [light, blue]];
  const dice = new Dice(80);
  return [-1, 1].flatMap((side) =>
    Array.from({ length: 9 }, (_, n) => {
      const i = 8 - n;
      const length = Math.round(dice.roll(74, 92));
      const tilt = Math.round(35.5 + dice.roll(-5.7, 5.7));
      const turn = side < 0 ? `translate(14 ${16 + 48.75 * i}) rotate(${180 - tilt}) scale(1 -1)` : `translate(410 ${16 + 48.75 * i}) rotate(${tilt})`;
      const part = (t: number) => Math.round(length * t);
      const [upper, lower] = colors[(i * 2 + (side > 0 ? 1 : 0)) % 3];
      return {
        turn,
        upper: { color: upper, d: `M-10 0C10 -22 ${part(0.6)} -24 ${length} 4L-10 4Z` },
        lower: { color: lower, d: `M-10 2L${length} 4C${part(0.7)} 24 ${part(0.3)} 24 ${part(0.16)} 18L${part(0.12)} 8L${part(0.02)} 18Z` },
      };
    }),
  );
})();

function TrackIcon({ name }: { name: keyof typeof icons }) {
  const { fill, stroke, cut, top } = iconOf(name);
  return (
    <svg aria-hidden="true" viewBox="-26 -24 52 48" className="track-icon">
      {fill && <path d={fill} />}
      {stroke && <path d={stroke} fill="none" stroke="currentColor" strokeWidth={ICON_STROKE} strokeLinecap="round" />}
      {cut && <path d={cut} className="track-icon-cut" />}
      {top && <path d={top} />}
    </svg>
  );
}

type TrackBoxProps = {
  /** The stage moves the box in along with the scroll. */
  ref: Ref<HTMLDivElement>;
  tracks: Track[];
  shown: number | null;
  optionProps: (index: number) => ComponentProps<"button">;
};

/** The box that tells about the track whose feather is picked */
export function TrackBox({ ref, tracks, shown, optionProps }: TrackBoxProps) {
  const track = shown === null ? undefined : tracks[shown];

  return (
    <div ref={ref} className="track-box">
      <svg aria-hidden="true" viewBox="0 0 424 456" preserveAspectRatio="none" className="absolute inset-0 -z-10 size-full overflow-visible">
        {fringe.map(({ turn, upper, lower }) => (
          <g key={turn} transform={turn}>
            <path fill={upper.color} d={upper.d} />
            <path fill={lower.color} d={lower.d} />
          </g>
        ))}
        <path className="fill-shade" d="M9 18L429 8L437 464L15 472Z" />
        <path className="fill-sun" d="M-7 -3L427 -13L435 459L-1 469Z" />
        <path className="fill-cream" d="M0 6L420 -4L428 452L6 460Z" />
      </svg>
      <h2 id="tracks-heading" aria-label={HEADING} className={cx("cut-out-title font-river", track && "sr-only")}>
        <CutOutLetters text={HEADING} />
      </h2>
      <div id="track-details" aria-live="polite" className="track-details">
        {track ? (
          <>
            <h3 aria-label={track.name} className="cut-out-title font-river">
              <CutOutLetters text={track.name} />
            </h3>
            <p>{track.description}</p>
          </>
        ) : (
          <p className="track-prompt">
            {tracks.length === 0 ? (
              "We’re still choosing them. Check back soon."
            ) : (
              <>
                <span className="track-hover">Hover over</span>
                <span className="track-tap">Tap</span> a falcon feather to learn more
              </>
            )}
          </p>
        )}
      </div>
      <ul className="track-squares">
        {tracks.map(({ name, icon }, i) => (
          <li key={name}>
            <button
              {...optionProps(i)}
              aria-pressed={i === shown}
              aria-controls="track-details"
              className="track-square"
            >
              <TrackIcon name={icon} />
              <span className="sr-only">{name}</span>
            </button>
          </li>
        ))}
      </ul>
      <noscript>
        <dl className="track-list">
          {tracks.map(({ name, description }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      </noscript>
    </div>
  );
}
