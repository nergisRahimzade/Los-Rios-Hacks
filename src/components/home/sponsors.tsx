import Image from "next/image";
import { sponsorTiers, type Sponsor } from "../../../content/sponsors";
import { ButtonLink } from "@/components/ui/button";
import { ExternalLink } from "@/components/ui/external-link";
import { CutOutLetters } from "./cut-out-letters";

/** The largest tier comes first and gets the largest bubbles. Any further tiers use the last size. */
const sizes = ["large", "medium", "small"];

/** A bubble made like the hero's droplets */
function SponsorBubble({ sponsor }: { sponsor: Sponsor }) {
  return (
    <ExternalLink href={sponsor.url} className="sponsor-bubble">
      <svg aria-hidden="true" viewBox="0 0 100 100">
        <circle className="bubble-shade" cx="50" cy="50" r="46.3" />
        <circle className="bubble-face" cx="46.5" cy="45" r="45.4" />
        <path className="fill-white" d="M14 42C18 26 28 16 42 13C32 19 23 28 19 41C18 45 13 46 14 42Z" />
      </svg>
      {sponsor.logo ? (
        <span className="relative size-[66%]">
          <Image src={sponsor.logo} alt={sponsor.name} fill sizes="16rem" className="object-contain" />
        </span>
      ) : (
        <span className="sponsor-name" data-long={sponsor.name.length > 18 || undefined}>
          {sponsor.name}
        </span>
      )}
    </ExternalLink>
  );
}

/** They float in the river under the beaver, below the college logos. See BeaverRiver. */
export function Sponsors() {
  const tiers = sponsorTiers.filter((tier) => tier.sponsors.length > 0);

  return (
    <section id="sponsors" aria-labelledby="sponsors-heading" className="sponsors">
      <h2 id="sponsors-heading" aria-label="Our Sponsors" className="cut-out-title font-river">
        <CutOutLetters text="Our" />
        <span aria-hidden="true" className="title-gap" />
        <CutOutLetters text="Sponsors" />
      </h2>
      {tiers.length === 0 && (
        <div className="sponsors-soon">
          <p>Our first sponsors will appear here.</p>
          <ButtonLink href="/sponsor">Sponsor us</ButtonLink>
        </div>
      )}
      {tiers.map((tier, i) => (
        <div key={tier.name} className="sponsor-tier" data-size={sizes[Math.min(i, sizes.length - 1)]}>
          <h3 id={`sponsors-${i}`} className="font-river">
            {tier.name}
          </h3>
          <ul aria-labelledby={`sponsors-${i}`}>
            {tier.sponsors.map((sponsor) => (
              <li key={sponsor.name}>
                <SponsorBubble sponsor={sponsor} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
