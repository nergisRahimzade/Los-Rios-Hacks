"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { event } from "../../../content/event";
import { MenuPanel } from "./menu-panel";
import { menuLinks, sectionLinks } from "./nav-links";
import { SignBoard } from "./sign-board";
import { SlimRiver } from "./slim-river";
import { useCurrentSection } from "./use-current-section";
import { useMenu } from "./use-menu";

const sectionIds = sectionLinks.map((link) => link.id);

/** The home page starts with the big river, which is the menu until it scrolls away. */
export const BIG_MENU_ID = "river-menu";

function useBigMenuShown(isHome: boolean) {
  const [shown, setShown] = useState(true);

  useEffect(() => {
    const menu = isHome && document.getElementById(BIG_MENU_ID);
    if (!menu) return;
    const observer = new IntersectionObserver((entries) => setShown(entries[entries.length - 1].isIntersecting));
    observer.observe(menu);
    return () => observer.disconnect();
  }, [isHome]);

  return isHome && shown;
}

/** The slim river at the top of every page. */
export function SiteHeader() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const currentSection = useCurrentSection(sectionIds, isHome);
  const menuButton = useRef<HTMLButtonElement>(null);
  const menu = useMenu(menuButton);
  const away = useBigMenuShown(isHome) && !menu.open;
  const current = isHome
    ? sectionLinks.find(({ id }) => id === currentSection)?.label
    : menuLinks.find(({ href }) => href === pathname)?.label;

  return (
    <header
      {...menu.containerProps}
      className={cx(
        "sticky top-0 isolate z-50 -mb-6 h-24 transition-[translate,visibility] duration-300 ease-out",
        // It stays while the keyboard is on one of its links.
        away && "not-has-focus-visible:invisible not-has-focus-visible:-translate-y-32",
      )}
    >
      <nav aria-label={isHome ? "Main, while scrolling" : "Main"}>
        <SlimRiver
          current={current}
          running={!away}
          onFollow={menu.follow}
          menuButton={{
            ref: menuButton,
            "aria-expanded": menu.open,
            "aria-controls": "slim-menu",
            onClick: menu.toggle,
          }}
          home={
            <Link
              href="/"
              aria-label={`${event.name}, home`}
              onClick={() => {
                menu.close();
                // The router doesn't scroll when you're already on this page.
                if (isHome) window.scrollTo({ top: 0 });
              }}
              className="slim-sign"
            >
              <SignBoard className="block w-full overflow-visible" />
            </Link>
          }
        />
        <MenuPanel
          id="slim-menu"
          open={menu.open}
          current={current}
          onFollow={menu.follow}
          className="top-28 max-h-[calc(100dvh-8rem)] lg:hidden"
        />
      </nav>
    </header>
  );
}
