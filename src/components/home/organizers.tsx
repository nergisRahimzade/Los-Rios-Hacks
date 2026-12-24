import { organizers } from "../../../content/organizers";
import { OrganizerPicker } from "./organizer-picker";
import { RippleRiver } from "./ripple-river";
import { Brush, Rocks } from "./scenery";

function Rays({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 60 120"
      className={`w-10 shrink-0 fill-none stroke-coral stroke-6 max-sm:hidden sm:w-14 ${className}`}
    >
      <path strokeLinecap="round" d="M8 14L48 36M4 60H46M8 106L48 84" />
    </svg>
  );
}

export function Organizers() {
  return (
    <section
      id="organizers"
      aria-labelledby="organizers-heading"
      className="relative isolate overflow-clip bg-gold px-5 pt-20 pb-80 text-night sm:pb-96"
    >
      <div className="flex items-center justify-center gap-4">
        <Rays className="" />
        <h2
          id="organizers-heading"
          className="border-4 border-night bg-night px-6 py-3 text-center font-display text-3xl font-black text-butter outline-4 outline-coral sm:px-10 sm:text-5xl"
        >
          Meet the organizers
        </h2>
        <Rays className="-scale-x-100" />
      </div>
      <div className="mx-auto mt-16 max-w-5xl">
        {organizers.length > 0 ? (
          <OrganizerPicker organizers={organizers} />
        ) : (
          <p className="text-center text-xl">We’ll introduce the team soon.</p>
        )}
      </div>
      <RippleRiver />
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 130"
        preserveAspectRatio="xMidYMax slice"
        className="pointer-events-none absolute inset-x-0 bottom-40 h-28 w-full sm:bottom-52 sm:h-32"
      >
        {[40, 210, 330, 560, 690, 860, 1080, 1190, 1400].map((x, i) => (
          <Brush key={x} x={x} y={106} scale={i % 2 === 0 ? 1.05 : 0.8} />
        ))}
        {[130, 450, 770, 980, 1300].map((x, i) => (
          <Rocks key={x} x={x} y={108} scale={i % 2 === 0 ? 0.9 : 0.7} />
        ))}
        <path className="fill-reed" d="M0 98C240 88 480 108 720 98C980 86 1220 108 1440 96V118C1220 130 980 108 720 120C480 130 240 110 0 120Z" />
      </svg>
    </section>
  );
}
