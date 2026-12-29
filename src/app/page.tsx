import { Activity } from "react";
import { About } from "@/components/home/about";
import { BeaverRiver } from "@/components/home/beaver-river";
import { CollegeLogos } from "@/components/home/college-logos";
import { Faq } from "@/components/home/faq";
import { ForestFlight } from "@/components/home/forest-flight";
import { GetInvolved } from "@/components/home/get-involved";
import { Hero } from "@/components/home/hero";
import { Organizers } from "@/components/home/organizers";
import { Schedule } from "@/components/home/schedule";
import { Sponsors } from "@/components/home/sponsors";
import { Tracks } from "@/components/home/tracks";

/**
 * Section ids are the navbar's scroll targets. Colors follow the light down the river. Each Activity starts up on
 * its own, so the hero's opening doesn't wait for the sections below it.
 */
export default function Home() {
  return (
    <>
      <Hero />
      <Activity>
        <About />
      </Activity>
      <Activity>
        <ForestFlight>
          <Tracks />
          <GetInvolved />
        </ForestFlight>
      </Activity>
      <Activity>
        <BeaverRiver
          below={
            <>
              <CollegeLogos />
              <Sponsors />
            </>
          }
        >
          <Faq />
          <Schedule />
        </BeaverRiver>
      </Activity>
      <Activity>
        <Organizers />
      </Activity>
    </>
  );
}
