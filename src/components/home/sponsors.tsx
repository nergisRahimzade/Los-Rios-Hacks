import Image from "next/image";
import { sponsorTiers, type Sponsor } from "../../../content/sponsors";
import { cx } from "@/lib/cx";
import { Rocks } from "./scenery";

/** Box and text sizes, largest tier first. Any further tiers use the last one. */
const sizes = [
  "h-28 w-64 text-2xl sm:h-36 sm:w-80 sm:text-3xl",
  "h-24 w-56 text-xl sm:h-28 sm:w-64 sm:text-2xl",
  "h-20 w-36 text-lg sm:h-24 sm:w-52 sm:text-xl",
];

const bubbles = [
  [90, 560, 14], [130, 380, 8], [210, 640, 10], [330, 480, 7], [1130, 600, 12],
  [1190, 420, 8], [1290, 560, 16], [1340, 340, 9], [1400, 660, 8], [40, 300, 9],
];

const weeds = [
  [70, 190, "stroke-reed"], [110, 130, "stroke-moss"], [150, 220, "stroke-reed"],
  [330, 110, "stroke-moss"], [380, 160, "stroke-reed"], [480, 100, "stroke-moss"], [560, 90, "stroke-reed"],
  [620, 150, "stroke-moss"], [670, 80, "stroke-reed"], [760, 170, "stroke-reed"],
  [820, 100, "stroke-moss"], [1010, 150, "stroke-reed"], [1050, 100, "stroke-moss"],
  [1240, 210, "stroke-reed"], [1290, 140, "stroke-moss"], [1330, 240, "stroke-reed"],
  [1390, 160, "stroke-moss"],
] as const;

/** A strand of seaweed. Origin is where it meets the riverbed. */
function weedPath(height: number) {
  const step = height / 3;
  return `M0 0C-22 ${-step / 2} 22 ${-step} 0 ${-step * 1.5}C-18 ${-step * 2} 16 ${-step * 2.5} 4 ${-height}`;
}

function Underwater() {
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 800"
        preserveAspectRatio="xMidYMin slice"
        className="absolute inset-0 -z-10 size-full"
      >
        <path className="fill-glint opacity-15" d="M260 0H420L180 800H-120ZM640 0H730L700 800H480ZM1010 0H1180L1420 800H1120Z" />
        {bubbles.map(([x, y, r], i) => (
          <circle
            key={x}
            className="bubble fill-glint/20 stroke-glint stroke-2"
            cx={x}
            cy={y}
            r={r}
            style={{ animationDelay: `${i * -1.7}s`, animationDuration: `${8 + (i % 4) * 2}s` }}
          />
        ))}
      </svg>
      {/* The surface, seen as you sink below it */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="absolute inset-x-0 -top-px -z-10 h-20 w-full sm:h-28"
      >
        <path className="fill-river" d="M0 0H1440V84C1260 120 1080 60 900 84C700 110 520 62 340 88C200 106 90 96 0 78Z" />
        <path className="fill-glint" d="M0 0H1440V56C1260 92 1080 32 900 56C700 82 520 34 340 60C200 78 90 68 0 50Z" />
        <path className="fill-night" d="M0 0H1440V38C1260 74 1080 14 900 38C700 64 520 16 340 42C200 60 90 50 0 32Z" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 280"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 -bottom-px -z-10 h-48 w-full sm:h-64"
      >
        {weeds.map(([x, height, color], i) => (
          <g key={x} transform={`translate(${x} 262)`}>
            <path
              className={cx("seaweed fill-none stroke-14", color)}
              strokeLinecap="round"
              d={weedPath(height)}
              style={{ animationDelay: `${i * -0.8}s` }}
            />
          </g>
        ))}
        <Rocks x={230} y={258} scale={0.9} />
        <Rocks x={920} y={260} scale={0.7} />
        <path className="fill-bark" d="M0 244C240 222 480 262 760 246C1020 232 1220 262 1440 240V280H0Z" />
      </svg>
    </>
  );
}

function SponsorLink({ sponsor, size }: { sponsor: Sponsor; size: string }) {
  return (
    <a
      href={sponsor.url}
      target="_blank"
      rel="noopener noreferrer"
      className={cx(
        "relative grid place-items-center rounded-[2rem] border-4 border-glint bg-mist px-4 text-center font-display leading-tight font-black text-night transition duration-200 hover:-translate-y-1 hover:border-gold hover:bg-white",
        size,
      )}
    >
      {sponsor.logo ? (
        <span className="absolute inset-4">
          <Image src={sponsor.logo} alt={sponsor.name} fill sizes="20rem" className="object-contain" />
        </span>
      ) : (
        sponsor.name
      )}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export function Sponsors() {
  const tiers = sponsorTiers.filter((tier) => tier.sponsors.length > 0);

  return (
    <section
      id="sponsors"
      aria-labelledby="sponsors-heading"
      className="relative isolate overflow-clip bg-deep px-5 pt-32 pb-60 text-mist sm:pt-40 sm:pb-80"
    >
      <Underwater />
      <div className="submerge mx-auto max-w-5xl text-center">
        <h2 id="sponsors-heading" className="font-display text-4xl font-black text-butter sm:text-5xl">
          Our sponsors
        </h2>
        {tiers.map((tier, i) => (
          <div key={tier.name} className="mt-10">
            <h3 id={`sponsors-${i}`} className="font-display text-2xl font-black">
              {tier.name}
            </h3>
            <ul aria-labelledby={`sponsors-${i}`} className="mt-4 flex flex-wrap justify-center gap-4 sm:gap-6">
              {tier.sponsors.map((sponsor) => (
                <li key={sponsor.name}>
                  <SponsorLink sponsor={sponsor} size={sizes[Math.min(i, sizes.length - 1)]} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
