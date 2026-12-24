import { About } from "@/components/home/about";
import { CollegeLogos } from "@/components/home/college-logos";
import { Faq } from "@/components/home/faq";
import { GetInvolved } from "@/components/home/get-involved";
import { Hero } from "@/components/home/hero";
import { RiverValley } from "@/components/home/river-valley";
import { Sponsors } from "@/components/home/sponsors";
import { Tracks } from "@/components/home/tracks";

type UpcomingSectionProps = { id: string; title: string; colors: string };

/** Stands in for a section that hasn't been built yet. */
function UpcomingSection({ id, title, colors }: UpcomingSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={`min-h-[50vh] px-5 py-20 ${colors}`}
    >
      <h2 id={`${id}-heading`} className="mx-auto max-w-6xl font-display text-4xl font-black">
        {title}
      </h2>
    </section>
  );
}

/** Section ids are the navbar's scroll targets. Colors follow the light down the river. */
export default function Home() {
  return (
    <>
      <Hero />
      <About />
      <Tracks />
      <GetInvolved />
      <RiverValley
        left={<Faq />}
        right={
          <section id="schedule" aria-labelledby="schedule-heading">
            <h2 id="schedule-heading" className="font-display text-5xl font-black">
              Schedule
            </h2>
            <p className="mt-6 text-xl text-mist">Coming soon.</p>
          </section>
        }
      />
      <CollegeLogos />
      <Sponsors />
      <UpcomingSection id="organizers" title="Meet the organizers" colors="bg-gold text-night" />
    </>
  );
}
