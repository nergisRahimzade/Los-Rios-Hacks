"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type MouseEvent } from "react";
import { useApplyClick } from "@/components/auth/account-popup";
import { cx } from "@/lib/cx";
import { pageLinks, sectionLinks } from "./nav-links";
import { River, riverOffset } from "./river";
import { useCurrentSection } from "./use-current-section";

const sectionIds = sectionLinks.map((link) => link.id);

export function SiteHeader() {
  const pathname = usePathname();
  const currentSection = useCurrentSection(sectionIds, pathname === "/");
  // Remembers the page, so the browser's Back button closes the menu too.
  const [menuPage, setMenuPage] = useState<string | null>(null);
  const menuOpen = menuPage === pathname;
  const handleApplyClick = useApplyClick();
  const menuButton = useRef<HTMLButtonElement>(null);

  const links = [
    ...sectionLinks.map(({ id, label }) => ({
      href: `/#${id}`,
      label,
      current: currentSection === id ? ("location" as const) : undefined,
    })),
    ...pageLinks.map(({ href, label }) => ({
      href,
      label,
      current: pathname === href ? ("page" as const) : undefined,
    })),
  ];
  const columns = links.length + 1;

  function followLink(event: MouseEvent<HTMLAnchorElement>, href: string) {
    // The menu is about to hide its links, so give the popup a visible place to return focus to.
    if (menuOpen) menuButton.current?.focus();
    setMenuPage(null);
    if (href === "/apply") handleApplyClick(event);
    // The router ignores a link to the section already in the address bar, so scroll there here.
    if (pathname === "/" && href === `/${window.location.hash}`) {
      document.getElementById(href.slice(2))?.scrollIntoView();
    }
  }

  function linkClass(href: string, current: boolean) {
    return cx(
      "rounded-full px-2 py-2 whitespace-nowrap xl:px-3 transition-colors",
      current
        ? "bg-mist"
        : href === "/apply"
          ? "bg-night text-butter hover:bg-deep hover:text-mist"
          : "hover:bg-orange",
    );
  }

  return (
    <header
      className="sticky top-0 isolate z-50 -mb-6 h-24 text-night"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !menuOpen) return;
        setMenuPage(null);
        menuButton.current?.focus();
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next && !event.currentTarget.contains(next)) setMenuPage(null);
      }}
    >
      <River />
      <nav aria-label="Main" className="font-display text-lg font-black lg:text-base xl:text-lg">
        <div
          className="flex h-16 items-center justify-between px-5 lg:grid lg:justify-items-center lg:px-0"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          <Link
            href="/"
            onClick={() => {
              setMenuPage(null);
              // The router doesn't scroll when you're already on this page.
              if (pathname === "/") window.scrollTo({ top: 0 });
            }}
            className="inline-flex min-h-11 items-center rounded-full py-1 leading-none"
            style={{ translate: `0 ${riverOffset(0.5 / columns)}px` }}
          >
            <span>
              Los Rios <span className="lg:block">Hacks</span>
            </span>
          </Link>

          <ul className="hidden lg:contents">
            {links.map(({ href, label, current }, i) => (
              <li
                key={href}
                style={{ translate: `0 ${riverOffset((i + 1.5) / columns)}px` }}
              >
                <Link
                  href={href}
                  aria-current={current}
                  onClick={(event) => followLink(event, href)}
                  className={linkClass(href, Boolean(current))}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>

          <button
            ref={menuButton}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="phone-menu"
            onClick={() => setMenuPage(menuOpen ? null : pathname)}
            className="min-h-11 rounded-full bg-night px-5 text-butter lg:hidden"
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
        </div>

        <ul
          id="phone-menu"
          hidden={!menuOpen}
          className="absolute inset-x-3 top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-3xl border-4 border-night bg-gold p-3 text-xl sm:columns-2 lg:hidden"
        >
          {links.map(({ href, label, current }) => (
            <li key={href} className="break-inside-avoid py-1">
              <Link
                href={href}
                aria-current={current}
                onClick={(event) => followLink(event, href)}
                className={cx("block min-h-11", linkClass(href, Boolean(current)))}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
