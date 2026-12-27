import type { Metadata } from "next";
import { contact } from "../../../content/contact";
import { event } from "../../../content/event";
import {
  packetPath,
  sponsorReasons,
  startupBundle,
  startupPackages,
  tierNote,
} from "../../../content/sponsorship";
import { CutBoard, CutTitle, CutWords, Star } from "@/components/river-page/board";
import { Crossing, FlowerField, Grove, Valley } from "@/components/river-page/scenery";
import { SponsorApplication } from "@/components/sponsor/sponsor-application";
import { TierTable } from "@/components/sponsor/tier-table";
import { buttonClass } from "@/components/ui/button-style";

export const metadata: Metadata = {
  title: "Sponsor us",
  description: `Support student builders at ${event.name}. See the sponsorship tiers and download the packet.`,
};

const contactLink = `mailto:${contact.email}?subject=${encodeURIComponent(`Sponsoring ${event.name}`)}`;

function PacketLink() {
  return (
    <a href={packetPath} download className={buttonClass("secondary")}>
      Download the packet (PDF)
    </a>
  );
}

/** The boards are each cut a little differently. */
const reasonCuts = [
  { tab: "66%", step: 26 },
  { tab: "72%", step: 22 },
  { tab: "60%", step: 28 },
];
const packageCuts = [
  { tab: "76%", step: 22 },
  { tab: "70%", step: 22 },
];

/** The event's name goes on two lines below "Sponsor". */
const nameWords = event.name.split(" ");

export default function SponsorPage() {
  return (
    <div className="river-look">
      <section aria-labelledby="sponsor-heading" className="valley">
        <Valley />
        <CutBoard tab="70%" step={56} className="valley-sign">
          <h1 id="sponsor-heading">
            <span className="sr-only">Sponsor {event.name}</span>
            <span aria-hidden="true">
              <CutWords text="Sponsor" />
              <CutWords text={nameWords.slice(0, 2).join(" ")} cuts={2} />
              <CutWords text={nameWords.slice(2).join(" ")} />
            </span>
          </h1>
          <p>Help students spend {event.dateLabel}, building something new.</p>
          <Star />
          <Star />
          <Star />
        </CutBoard>
        <div className="button-row">
          <a href={contactLink} className={buttonClass()}>
            Contact us
          </a>
          <PacketLink />
        </div>
      </section>

      <div className="grove">
        <Grove />
        <section aria-labelledby="why-heading" className="grove-part">
          <h2 id="why-heading">
            <CutTitle text="Why sponsor?" />
          </h2>
          <ul className="reasons">
            {sponsorReasons.map((reason, i) => (
              <li key={reason.title}>
                <CutBoard {...reasonCuts[i % reasonCuts.length]}>
                  <h3>
                    <CutTitle text={reason.title} />
                  </h3>
                  <p>{reason.description}</p>
                  <p className="good-for">
                    <strong>Good for:</strong> {reason.goodFor}
                  </p>
                  <Star />
                </CutBoard>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="tiers-heading" className="grove-part">
          <h2 id="tiers-heading">
            <CutTitle text="Sponsorship tiers" />
          </h2>
          <p>Every tier includes your logo on our website and event slides.</p>
          <TierTable />
          <p className="tier-note">{tierNote}</p>

          <h3>
            <CutTitle text="Startup packages" />
          </h3>
          <p>For companies with fewer than 50 people. {startupBundle}.</p>
          <ul className="packages">
            {startupPackages.map((item, i) => (
              <li key={item.name}>
                <CutBoard {...packageCuts[i % packageCuts.length]}>
                  <h4>
                    <CutTitle text={item.name} />
                  </h4>
                  <p className="price">{item.price}</p>
                  <p>{item.summary}</p>
                </CutBoard>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="contact-heading" className="crossing">
        <Crossing />
        <CutBoard tab="38%" className="talk">
          <h2 id="contact-heading">
            <CutTitle text="Let’s talk" />
          </h2>
          <p>
            Have a question, or something else in mind? Email us at <a href={contactLink}>{contact.email}</a>.
          </p>
          <div className="button-row">
            <a href="#apply" className={buttonClass()}>
              Apply to be a sponsor
            </a>
            <a href={contactLink} className={buttonClass("secondary")}>
              Contact us
            </a>
            <PacketLink />
          </div>
          <Star />
          <Star />
        </CutBoard>
      </section>

      <section id="apply" aria-labelledby="apply-heading" className="flowers">
        <FlowerField />
        <CutBoard tone="paper" className="form-board">
          <h2 id="apply-heading">
            <CutTitle text="Apply to be a sponsor" />
          </h2>
          <p>Tell us a little about you, and we’ll email you to talk about the details.</p>
          <SponsorApplication />
        </CutBoard>
      </section>
    </div>
  );
}
