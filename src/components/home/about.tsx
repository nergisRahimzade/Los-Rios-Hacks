import { event } from "../../../content/event";
import { Brush, Rocks } from "./scenery";

/** Tall trunks and rocks that frame one side of the clearing. */
function Grove({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 640"
      preserveAspectRatio="xMinYMax slice"
      className={`about-reveal pointer-events-none absolute bottom-0 -z-10 h-full w-[24vw] max-w-80 ${className}`}
    >
      <path className="fill-moss" d="M160 640C170 420 150 240 170 60H214C206 240 220 420 236 640Z" />
      <path className="fill-bark" d="M20 640C40 420 14 220 26 0H104C96 220 104 430 136 640Z" />
      <path className="fill-none stroke-night/35 stroke-6" strokeLinecap="round" d="M54 90C62 170 50 240 58 320M82 260C90 340 80 420 92 510M50 400C56 460 50 520 56 590" />
      <path
        className="fill-reed"
        d="M-20-20H300C312 30 280 62 240 56C232 98 176 104 154 76C132 118 74 118 58 84C36 108-10 100-20 70Z"
      />
      <path className="fill-moss" d="M-20-20H250C240 14 204 22 184 8C160 40 112 38 98 14C70 42 14 40-20 20Z" />
      <Brush x={210} y={640} scale={1.1} />
      <Rocks x={104} y={640} scale={1.25} />
    </svg>
  );
}

export function About() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="relative isolate overflow-hidden bg-mist px-5 py-20 text-night sm:min-h-[70vh] sm:py-28"
    >
      <Grove className="left-0 max-sm:hidden" />
      <Grove className="right-0 -scale-x-100 max-sm:hidden" />
      <div className="about-reveal mx-auto max-w-xl rounded-3xl border-4 border-gold bg-night px-7 py-9 text-xl leading-relaxed text-mist sm:w-[52vw] sm:px-10">
        <h2 id="about-heading" className="font-display text-4xl font-black text-butter">
          About
        </h2>
        {event.about.map((paragraph) => (
          <p key={paragraph} className="mt-4">
            {paragraph}
          </p>
        ))}
      </div>
    </section>
  );
}
