"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps, CSSProperties } from "react";
import { contact } from "../../../content/contact";
import { event } from "../../../content/event";
import { CutOutLetters } from "@/components/home/cut-out-letters";
import { Still } from "@/components/home/still";
import { ExternalLink } from "@/components/ui/external-link";

const linkStyle =
  "inline-flex min-h-11 items-center underline decoration-2 underline-offset-4 transition-colors hover:text-gold hover:decoration-4";

/** For the pages that only the team sees */
function PlainFooter() {
  return (
    <footer className="bg-night px-5 py-10 text-mist">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 text-center sm:flex-row sm:justify-between sm:text-left">
        <div>
          <p className="font-display text-2xl font-black text-butter">{event.name}</p>
          <p>{event.dateLabel}</p>
          <a href={`mailto:${contact.email}`} className={linkStyle}>
            {contact.email}
          </a>
        </div>
        <Link href="/hacker-portal" className={linkStyle}>
          Hacker portal
        </Link>
        <ul aria-label="Social links" className="flex flex-wrap justify-center gap-x-6">
          {contact.socials.map(({ label, url }) => (
            <li key={label}>
              <ExternalLink href={url} className={linkStyle}>
                {label}
              </ExternalLink>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}

/** Where the current has carried each link: how far down in units, how crooked, and where its bobbing starts */
const afloat = (i: number) => {
  const [y, tilt] = [[4, -2], [-9, 1.5], [7, 2.2], [-4, -1.6]][i % 4];
  return { "--y": `calc(${y} * var(--unit))`, "--tilt": `${tilt}deg`, "--start": `${i * -1.7}s` } as CSSProperties;
};

const floating = (i: number): ComponentProps<"a"> => ({ className: "afloat", style: afloat(i) });

/** The other pages end in a river, so there the footer lies in the water and has no background of its own. */
function RiverFooter() {
  return (
    <footer className="river-footer">
      <div>
        <div className="river-footer-plants">
          <Still folder="meadow" name="foot" />
        </div>
        <div className="river-footer-name">
          <p>
            <span className="sr-only">{event.name}</span>
            {event.name.split(" ").map((word) => (
              <span key={word} className="cut-out-title font-river">
                <CutOutLetters text={word} />
              </span>
            ))}
          </p>
          <p>
            <span>{event.dateLabel}</span>
            <a href={`mailto:${contact.email}`} {...floating(2)}>
              {contact.email}
            </a>
          </p>
        </div>
        <ul aria-label="More links">
          <li>
            <Link href="/hacker-portal" {...floating(0)}>
              Hacker portal
            </Link>
          </li>
          {contact.socials.map(({ label, url }, i) => (
            <li key={label}>
              <ExternalLink href={url} {...floating(i + 1)}>
                {label}
              </ExternalLink>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}

export function SiteFooter() {
  return /^\/(admin|components)(\/|$)/.test(usePathname()) ? <PlainFooter /> : <RiverFooter />;
}
