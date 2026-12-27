import type { Metadata } from "next";
import { contact } from "../../../content/contact";
import { event } from "../../../content/event";
import { packetPath, sponsorReasons } from "../../../content/sponsorship";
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
          <ul className="mt-10 grid gap-x-14 gap-y-10 sm:grid-cols-2">
            {sponsorReasons.map((reason) => (
              <li key={reason.title} className="border-l-6 border-coral pl-5">
                <h3 className="font-display text-2xl font-black">{reason.title}</h3>
                <p className="mt-2 max-w-prose text-xl leading-relaxed">{reason.description}</p>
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
          <p className="mt-3 mb-8 text-xl">
            These are a draft. We’ll confirm the prices and benefits soon.
          </p>
          <TierTable />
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
