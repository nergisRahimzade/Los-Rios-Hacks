import { ApplyLink } from "@/components/auth/apply-link";
import { dateLabel } from "@/lib/sacramento-time";
import { event } from "../../../content/event";
import { Countdown } from "./countdown";
import { RiverScene } from "./river-scene";

/**
 * On short phones the title gives up height, so the date, school, deadline and Apply all fit
 * without scrolling. The 25.2rem is what they need besides the title, which is 4.65 times its font
 * size tall.
 */
function Title() {
  return (
    <h1
      aria-label={event.name}
      className="relative isolate w-[5.4em] pt-[0.28em] pb-[0.35em] font-display text-[clamp(min(2rem,13vw),min(12vw,8.4svh,(100svh-25.2rem)/4.65),5rem)] leading-none font-black text-butter lg:text-[clamp(3rem,min(6vw,8.2svh),6rem)]"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 -z-10 size-full overflow-visible"
      >
        <path
          className="fill-night stroke-gold stroke-8"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
          d="M0 0H62V26H100V100H12V52H0Z"
        />
      </svg>
      <span aria-hidden="true">
        <span className="block pl-[0.4em]">Los</span>
        <span className="block pl-[1.15em]">Rios</span>
        <span className="block pl-[1.15em]">Hacks</span>
        <span className="block pl-[1.15em]">2027</span>
      </span>
    </h1>
  );
}

function ApplyBy() {
  return (
    <div className="relative isolate flex min-h-28 w-40 max-[359px]:w-32 flex-col items-center justify-center px-4 pb-3 text-center text-night sm:w-52 sm:min-h-36">
      <svg
        aria-hidden="true"
        viewBox="0 0 208 176"
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-0 -z-10 h-[122%] w-full overflow-visible"
      >
        <path
          className="fill-mist stroke-night stroke-4"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
          d="M40 4C80-2 140-2 174 6C204 14 206 40 204 74C202 118 196 138 160 142C130 146 100 146 78 144C60 158 38 168 14 174C28 160 34 148 34 136C6 126 2 104 4 70C4 32 10 8 40 4Z"
        />
        <g className="fill-coral opacity-60">
          {[
            [44, 128, 5],
            [58, 134, 5],
            [40, 142, 4.5],
            [54, 147, 4],
            [38, 155, 3.5],
            [72, 139, 4],
            [30, 164, 2.5],
            [30, 118, 3.5],
            [86, 136, 3],
          ].map(([cx, cy, r]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
          ))}
        </g>
      </svg>
      <span className="font-display text-xl font-black sm:text-2xl">Apply by</span>
      <span className="text-lg leading-tight font-semibold sm:text-xl">
        {event.applicationsClose ? dateLabel(event.applicationsClose) : "Date coming soon"}
      </span>
    </div>
  );
}

function ApplyDrop() {
  return (
    <ApplyLink
      className="group hero-float relative isolate flex h-20 w-56 items-center justify-center rounded-full pl-10 font-display text-3xl font-black text-night sm:h-28 sm:w-72 sm:text-5xl"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 288 112"
        preserveAspectRatio="none"
        className="absolute inset-0 -z-10 size-full overflow-visible"
      >
        <path
          className="fill-gold stroke-night stroke-5 transition-colors group-hover:fill-orange"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
          d="M4 66C50 50 88 18 138 7C212-8 284 14 284 56C284 98 212 118 146 106C110 99 92 80 74 72C52 66 28 66 4 66Z"
        />
        <path
          className="fill-none stroke-mist stroke-5"
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
          d="M196 14C234 16 262 28 270 46"
        />
      </svg>
      Apply
    </ApplyLink>
  );
}

export function Hero() {
  return (
    <section className="relative isolate min-h-[calc(100svh-4.5rem)] overflow-hidden px-5 pt-11 pb-6 lg:min-h-[max(33rem,calc(100svh-4.5rem))] lg:pt-14">
      <RiverScene />
      <div className="flex flex-col items-center gap-4 lg:absolute lg:top-14 lg:right-[8%]">
        <Title />
        <p className="-mt-1 rounded-2xl border-3 border-night bg-mist px-5 py-1.5 text-center leading-tight text-night lg:-mt-2">
          <span className="block text-xl font-bold sm:text-2xl">{event.dateLabel}</span>
          {event.school}
        </p>
      </div>
      <div className="mt-4 flex justify-center lg:absolute lg:right-[10%] lg:bottom-[6%] lg:mt-0">
        <ApplyDrop />
      </div>
      <div className="mt-4 flex flex-wrap items-start justify-center gap-6 max-[374px]:gap-3 lg:contents">
        <div className="order-2 lg:absolute lg:bottom-[5%] lg:left-[5%]">
          <Countdown />
        </div>
        <div className="lg:absolute lg:top-[24%] lg:left-[38%]">
          <ApplyBy />
        </div>
      </div>
    </section>
  );
}
