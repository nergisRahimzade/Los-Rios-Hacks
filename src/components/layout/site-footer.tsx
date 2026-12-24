import Link from "next/link";
import { contact } from "../../../content/contact";
import { event } from "../../../content/event";
import { ExternalLink } from "@/components/ui/external-link";

const linkStyle =
  "inline-flex min-h-11 items-center underline decoration-2 underline-offset-4 transition-colors hover:text-gold hover:decoration-4";

export function SiteFooter() {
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
        <Link href="/portal" className={linkStyle}>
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
