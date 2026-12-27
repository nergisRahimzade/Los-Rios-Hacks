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
import { Sunrise } from "@/components/sponsor/sunrise";
import { SponsorApplication } from "@/components/sponsor/sponsor-application";
import { TierTable } from "@/components/sponsor/tier-table";
import { base, buttonClass, padding } from "@/components/ui/button-style";
import { cx } from "@/lib/cx";

export const metadata: Metadata = {
  title: "Sponsor us",
  description: `Support student builders at ${event.name}. See the sponsorship tiers and download the packet.`,
};

/** Navy, so it stands out as the main action on the gold section. */
const applyClass = cx(
  base,
  padding.primary,
  "border-2 border-night bg-night text-butter hover:-translate-y-0.5 hover:bg-deep active:translate-y-0",
);

const contactLink = `mailto:${contact.email}?subject=${encodeURIComponent(`Sponsoring ${event.name}`)}`;

function PacketLink({ variant }: { variant: "primary" | "secondary" }) {
  return (
    <a href={packetPath} download className={buttonClass(variant)}>
      Download the packet (PDF)
    </a>
  );
}

export default function SponsorPage() {
  return (
    <>
      <section
        aria-labelledby="sponsor-heading"
        className="relative isolate overflow-hidden px-5 pt-20 pb-52 sm:pt-28 sm:pb-60"
      >
        <Sunrise />
        <div className="mx-auto max-w-6xl">
          <div className="max-w-xl rounded-3xl border-4 border-gold bg-night px-6 py-8 sm:px-10">
            <h1
              id="sponsor-heading"
              className="font-display text-4xl leading-tight font-black text-butter sm:text-5xl"
            >
              Sponsor {event.name}
            </h1>
            <p className="mt-4 text-xl leading-relaxed">
              Help students spend {event.dateLabel}, building something new.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={contactLink} className={buttonClass()}>
                Contact us
              </a>
              <PacketLink variant="secondary" />
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="why-heading" className="bg-mist px-5 py-20 text-night">
        <div className="mx-auto max-w-6xl">
          <h2 id="why-heading" className="font-display text-4xl font-black sm:text-5xl">
            Why sponsor?
          </h2>
          <ul className="mt-10 grid gap-x-14 gap-y-10 md:grid-cols-3">
            {sponsorReasons.map((reason) => (
              <li key={reason.title} className="border-l-6 border-coral pl-5">
                <h3 className="font-display text-2xl font-black">{reason.title}</h3>
                <p className="mt-2 max-w-prose text-xl leading-relaxed">{reason.description}</p>
                <p className="mt-2 text-lg">
                  <span className="font-semibold">Good for:</span> {reason.goodFor}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="tiers-heading" className="bg-deep px-5 py-20">
        <div className="mx-auto max-w-5xl">
          <h2 id="tiers-heading" className="font-display text-4xl font-black text-butter sm:text-5xl">
            Sponsorship tiers
          </h2>
          <p className="mt-3 mb-8 text-xl">Every tier includes your logo on our website and event slides.</p>
          <TierTable />
          <p className="mt-4 text-lg">{tierNote}</p>

          <h3 className="mt-14 font-display text-3xl font-black text-butter">Startup packages</h3>
          <p className="mt-2 text-xl">For companies with fewer than 50 people. {startupBundle}.</p>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2">
            {startupPackages.map((item) => (
              <li key={item.name} className="rounded-3xl border-4 border-gold bg-mist px-6 py-5 text-night">
                <h4 className="flex flex-wrap items-baseline justify-between gap-x-3 font-display text-2xl font-black">
                  {item.name} <span className="text-xl text-ember">{item.price}</span>
                </h4>
                <p className="mt-2 text-lg leading-relaxed">{item.summary}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="contact-heading" className="bg-gold px-5 py-20 text-center text-night">
        <h2 id="contact-heading" className="font-display text-4xl font-black sm:text-5xl">
          Let’s talk
        </h2>
        <p className="mx-auto mt-4 max-w-prose text-xl leading-relaxed">
          Have a question, or something else in mind? Email us at{" "}
          <a href={contactLink} className="font-semibold underline decoration-2 underline-offset-4">
            {contact.email}
          </a>
          .
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <a href="#apply" className={applyClass}>
            Apply to be a sponsor
          </a>
          <a href={contactLink} className={buttonClass("secondary")}>
            Contact us
          </a>
          <PacketLink variant="secondary" />
        </div>
      </section>

      <section id="apply" aria-labelledby="apply-heading" className="bg-mist px-5 py-20 text-night">
        <div className="mx-auto max-w-xl">
          <h2 id="apply-heading" className="font-display text-4xl font-black sm:text-5xl">
            Apply to be a sponsor
          </h2>
          <p className="mt-3 mb-8 text-xl leading-relaxed">
            Tell us a little about you, and we’ll email you to talk about the details.
          </p>
          <SponsorApplication />
        </div>
      </section>
    </>
  );
}
