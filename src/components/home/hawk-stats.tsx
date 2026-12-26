import { stats } from "../../../content/stats";

/** Lies over the picture. The hero's stage puts each stat on the hawk's near wing as it spreads. */
export function HawkStats() {
  return (
    <dl aria-label="The event in numbers" className="hawk-stats">
      {stats.map(({ value, label }) => (
        <div key={label} data-stat className="hawk-stat">
          <dt>{label}</dt>
          <dd>
            <span className="hawk-stat-panel" />
            <span className="hawk-stat-star" />
            <span className="sr-only">{value}</span>
            {[...value].map((character, i) => (
              <b key={i} aria-hidden="true">
                {character}
              </b>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
